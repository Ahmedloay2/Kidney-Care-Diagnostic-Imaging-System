using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using NephroCare.Application.DTOs.Imaging;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Exceptions;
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

    public async Task<StudyListResponse> ListStudiesAsync(string? patient, string? status, CancellationToken ct = default)
    {
        var all = await studies.GetAllAsync(
            include: q => q.Include(s => s.Patient).ThenInclude(p => p.User)
                           .Include(s => s.Appointment),
            cancellationToken: ct);

        IEnumerable<ImagingStudy> filtered = all;

        if (!string.IsNullOrWhiteSpace(patient))
        {
            var q = patient.Trim();
            filtered = filtered.Where(s =>
                s.Patient.User.Guid.ToString().Equals(q, StringComparison.OrdinalIgnoreCase) ||
                s.Patient.FullName.Contains(q, StringComparison.OrdinalIgnoreCase) ||
                s.Patient.NationalId.Contains(q, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<StudyStatus>(status, ignoreCase: true, out var parsedStatus))
        {
            filtered = filtered.Where(s => s.Status == parsedStatus);
        }

        var items = filtered
            .OrderByDescending(s => s.StudyDate)
            .ThenByDescending(s => s.Id)
            .Select(s => new StudyListItemResponse
            {
                StudyUid = s.StudyInstanceUid,
                Patient = new StudyPatientDto
                {
                    UserId = s.Patient.User.Guid,
                    FullName = s.Patient.FullName,
                    NationalId = s.Patient.NationalId
                },
                Appointment = new StudyAppointmentDto
                {
                    Id = s.Appointment.Guid,
                    ScheduledAt = s.Appointment.ScheduledAt
                },
                StudyDate = s.StudyDate,
                Status = s.Status.ToString().ToLowerInvariant()
            })
            .ToList();

        return new StudyListResponse { Items = items, Total = items.Count };
    }

    public async Task<StudyDetailResponse> GetStudyDetailAsync(string studyUid, CancellationToken ct = default)
    {
        var all = await studies.GetAllAsync(
            s => s.StudyInstanceUid == studyUid,
            include: q => q.Include(s => s.Patient).ThenInclude(p => p.User)
                           .Include(s => s.Appointment)
                           .Include(s => s.Reports),
            cancellationToken: ct);

        var study = all.FirstOrDefault()
            ?? throw new NotFoundException("Imaging study not found.");

        // If the caller is a Patient (not in Staff), restrict to their own 'reported' studies only
        var callerId = await actor.GetUserIdAsync(ct);
        var callerPatient = await patients.GetByAsync(p => p.UserId == callerId, ct);
        if (callerPatient is not null && (study.PatientId != callerPatient.Id || study.Status != StudyStatus.Reported))
            throw new NotFoundException("Study is not available or not yet reported.");

        var signedReport = study.Reports
            .FirstOrDefault(r => r.Type == ReportType.Radiology && r.Status == ReportStatus.Signed);

        var orthancInfo = await orthanc.GetStudyAsync(study.OrthancId, ct);

        return new StudyDetailResponse
        {
            StudyUid = study.StudyInstanceUid,
            Patient = new StudyPatientDto
            {
                UserId = study.Patient.User.Guid,
                FullName = study.Patient.FullName,
                NationalId = study.Patient.NationalId
            },
            Appointment = new StudyAppointmentDto
            {
                Id = study.Appointment.Guid,
                ScheduledAt = study.Appointment.ScheduledAt
            },
            StudyDate = study.StudyDate,
            Status = study.Status.ToString().ToLowerInvariant(),
            Modality = orthancInfo?.Modalities.FirstOrDefault() ?? "CT",
            SeriesDescription = orthancInfo?.SeriesDescription,
            SliceCount = orthancInfo?.SliceCount ?? 0,
            HasSignedReport = signedReport is not null,
            SignedReportId = signedReport?.Guid
        };
    }

    public async Task<List<StudyListItemResponse>> GetPatientStudiesAsync(Guid patientUserId, CancellationToken ct = default)
    {
        var allPatients = await patients.GetAllAsync(
            p => p.User.Guid == patientUserId,
            include: q => q.Include(p => p.User),
            cancellationToken: ct);

        if (allPatients.Count == 0)
            throw new NotFoundException("Patient not found.");

        var result = await ListStudiesAsync(patientUserId.ToString(), status: null, ct);
        return result.Items;
    }

    public async Task<StudyDetailResponse> ReassignStudyAsync(string studyUid, ReassignStudyRequest request, CancellationToken ct = default)
    {
        var actorUserId = await actor.GetUserIdAsync(ct);

        var matchedStudies = await studies.GetAllAsync(
            s => s.StudyInstanceUid == studyUid,
            include: q => q.Include(s => s.Patient).ThenInclude(p => p.User)
                           .Include(s => s.Appointment)
                           .Include(s => s.Reports),
            cancellationToken: ct);

        var study = matchedStudies.FirstOrDefault()
            ?? throw new NotFoundException("Imaging study not found.");

        // 409: A signed report exists
        if (study.Reports.Any(r => r.Status == ReportStatus.Signed))
            throw new ConflictException("Cannot reassign a study that already has a signed report.");

        var matchedPatients = await patients.GetAllAsync(
            p => p.User.Guid == request.PatientId,
            include: q => q.Include(p => p.User),
            cancellationToken: ct);

        var newPatient = matchedPatients.FirstOrDefault()
            ?? throw new NotFoundException("Target patient not found.");

        var matchedAppts = await appointments.GetAllAsync(
            a => a.Guid == request.AppointmentId,
            include: q => q.Include(a => a.ImagingStudy!),
            cancellationToken: ct);

        var newAppointment = matchedAppts.FirstOrDefault()
            ?? throw new NotFoundException("Target appointment not found.");

        // 409: Appointment already has a study
        if (newAppointment.ImagingStudy is not null && newAppointment.Id != study.AppointmentId)
            throw new ConflictException("The specified appointment already has an assigned imaging study.");

        // 422: Appointment is not an open CT read for that patient
        var isOpenCtReadForPatient =
            newAppointment.PatientId == newPatient.Id &&
            newAppointment.Type == AppointmentType.CtRead &&
            (newAppointment.Status == AppointmentStatus.Booked || newAppointment.Status == AppointmentStatus.CheckedIn);

        if (!isOpenCtReadForPatient)
            throw new ValidationException(new Dictionary<string, string[]>
            {
                ["appointment_id"] = ["Appointment is not an open CT read for that patient."]
            });

        var oldPatientUserId = study.Patient.User.Guid;
        var oldAppointmentGuid = study.Appointment.Guid;

        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            study.PatientId = newPatient.Id;
            study.AppointmentId = newAppointment.Id;
            study.UpdatedAt = clock.UtcNow;

            await unitOfWork.SaveChangesAsync(ct);

            await audit.LogAsync(actorUserId, "study_reassign", "imaging_study", study.Id,
                new
                {
                    study_uid = study.StudyInstanceUid,
                    from_patient_id = oldPatientUserId,
                    to_patient_id = newPatient.User.Guid,
                    from_appointment_id = oldAppointmentGuid,
                    to_appointment_id = newAppointment.Guid
                }, ct);

            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return await GetStudyDetailAsync(studyUid, ct);
    }
}