using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using NephroCare.Application.DTOs.Imaging;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services;

public class StudyImportService(
    IOrthancClient orthanc,
    IRepository<ImagingStudy> studies,
    IRepository<Patient> patients,
    IRepository<Appointment> appointments,
    IClock clock,
    IUnitOfWork unitOfWork,
    ICurrentActor actor,
    IAuditService audit,
    IServiceScopeFactory scopeFactory) : IStudyImportService
{
    public Task<ImportResultResponse> ImportFromNotificationAsync(string orthancId, CancellationToken ct = default) =>
        ImportAsync(orthancId, auditUserId: null, auditIgnored: true, ct);          // null user = system action

    public async Task<SyncStudiesResponse> SyncAsync(CancellationToken ct = default)
    {
        var userId = await actor.GetUserIdAsync(ct);
        var orthancIds = await orthanc.ListStudyIdsAsync(ct);                       // 502 when Orthanc is unreachable
        var known = (await studies.GetAllAsync(cancellationToken: ct)).Select(s => s.OrthancId).ToHashSet();

        var imported = 0;
        var skipped = 0;
        foreach (var id in orthancIds)
        {
            if (known.Contains(id)) { skipped++; continue; }

            // a scope (and DbContext) per study, so one failed save cannot poison the next ones
            using var scope = scopeFactory.CreateScope();
            var importer = scope.ServiceProvider.GetRequiredService<IStudyImportService>();
            var result = await importer.ImportAsync(id, userId, auditIgnored: false, ct);   // no audit spam on every Sync
            if (result.Result == "imported") imported++; else skipped++;
        }

        return new SyncStudiesResponse { Imported = imported, Skipped = skipped };
    }

    public async Task<ImportResultResponse> ImportAsync(string orthancId, int? auditUserId, bool auditIgnored,
        CancellationToken ct = default)
    {
        var info = await orthanc.GetStudyAsync(orthancId, ct);
        if (info is null || string.IsNullOrWhiteSpace(info.StudyInstanceUid))
            return Ignored("The study was not found in Orthanc.");

        // repeated notification: nothing to do
        if (await studies.ExistByAsync(s => s.StudyInstanceUid == info.StudyInstanceUid, ct))
            return new ImportResultResponse { Result = "already_imported" };

        if (!info.Modalities.Contains("CT"))
            return await IgnoreAsync(info, "The study is not a CT.", auditUserId, auditIgnored, ct);

        var nationalId = info.PatientId.Trim();
        var patient = await patients.GetByAsync(p => p.NationalId == nationalId, ct);
        if (patient is null)
            return await IgnoreAsync(info, "No patient has this national ID.", auditUserId, auditIgnored, ct);

        // the earliest open CT read (booked or checked in) that has no study yet
        var open = await appointments.GetAllAsync(
            a => a.PatientId == patient.Id
                 && a.Type == AppointmentType.CtRead
                 && (a.Status == AppointmentStatus.Booked || a.Status == AppointmentStatus.CheckedIn)
                 && a.ImagingStudy == null,
            cancellationToken: ct);
        var appointment = open.OrderBy(a => a.ScheduledAt).ThenBy(a => a.Id).FirstOrDefault();
        if (appointment is null)
            return await IgnoreAsync(info, "The patient has no open CT read appointment.", auditUserId, auditIgnored, ct);

        var study = new ImagingStudy
        {
            PatientId = patient.Id,
            AppointmentId = appointment.Id,
            StudyInstanceUid = info.StudyInstanceUid,
            OrthancId = info.OrthancId,
            StudyDate = info.StudyDate ?? clock.LocalToday,
            Status = StudyStatus.Received
        };

        try
        {
            await unitOfWork.ExecuteInTransactionAsync(async () =>
            {
                await studies.AddAsync(study, ct);
                await unitOfWork.SaveChangesAsync(ct);                              // generates study.Id
                await audit.LogAsync(auditUserId, "study_import", "imaging_study", study.Id,
                    new { study_uid = info.StudyInstanceUid, orthanc_id = info.OrthancId,
                          appointment_id = appointment.Guid, source = auditUserId is null ? "notification" : "sync" }, ct);
                await unitOfWork.SaveChangesAsync(ct);
            }, ct);
        }
        catch (DbUpdateException ex) when (ex.InnerException?.Message.Contains("duplicate key", StringComparison.OrdinalIgnoreCase) == true)
        {
            return new ImportResultResponse { Result = "already_imported" };       // lost a race with the other path
        }

        return new ImportResultResponse { Result = "imported" };
    }

    private async Task<ImportResultResponse> IgnoreAsync(OrthancStudyInfo info, string reason,
        int? userId, bool write, CancellationToken ct)
    {
        if (write)
        {
            // the study stays in Orthanc; Sync can import it later (no patient data in the audit row)
            await audit.LogAsync(userId, "study_unmatched", "imaging_study", null,
                new { orthanc_id = info.OrthancId, study_uid = info.StudyInstanceUid, reason }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }
        return Ignored(reason);
    }

    private static ImportResultResponse Ignored(string reason) => new() { Result = "ignored", Reason = reason };
}