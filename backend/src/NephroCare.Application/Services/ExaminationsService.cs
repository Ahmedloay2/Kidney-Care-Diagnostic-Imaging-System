using Microsoft.EntityFrameworkCore;
using NephroCare.Application.DTOs.Examinations;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Mappings;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services;

public class ExaminationsService(
    IRepository<Appointment> appointments,
    IRepository<Examination> examinations,
    IRepository<Icd10Code> icdCodes,
    IRepository<MedicalReport> reports,
    IRepository<AppUser> users,
    IAppointmentTransitions transitions,
    IClock clock,
    IUnitOfWork unitOfWork,
    ICurrentUserService currentUser,
    IAuditService audit) : IExaminationsService
{
    // ------------------------------------------------------------------ create

    public async Task<ExaminationResponse> CreateAsync(
        Guid appointmentId, CreateExaminationRequest request, CancellationToken ct = default)
    {
        var appointment = await appointments.GetByAsync(a => a.Guid == appointmentId, ct)
            ?? throw new NotFoundException("Appointment not found.");

        if (await examinations.ExistByAsync(e => e.AppointmentId == appointment.Id, ct))
            throw new ConflictException("An examination already exists for this appointment.");
        if (appointment.Type != AppointmentType.Consultation || appointment.Status != AppointmentStatus.CheckedIn)
            throw new ConflictException("An examination can only be recorded for a checked-in consultation.");

        var code = NormalizeCode(request.Icd10Code);
        await EnsureCodeExistsAsync(code, ct);

        var examination = new Examination
        {
            AppointmentId = appointment.Id,
            Appointment = appointment,
            Findings = request.Findings.Trim(),
            Icd10Code = code,
            ExaminedAt = clock.UtcNow
        };

        var actorId = await GetCurrentUserIdAsync(ct);

        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            // guarded: checked_in -> completed, so two simultaneous requests cannot both succeed
            if (!await transitions.TryTransitionAsync(
                    appointment, [AppointmentStatus.CheckedIn], AppointmentStatus.Completed, ct))
                throw new ConflictException("The appointment was changed by someone else. Reload and try again.");

            await examinations.AddAsync(examination, ct);
            await unitOfWork.SaveChangesAsync(ct);                        // generates examination.Id
            await audit.LogAsync(actorId, "examination_create", "examination", examination.Id,
                new { appointment_id = appointmentId, icd10_code = code }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return examination.ToResponse();
    }

    // ------------------------------------------------------------------ read

    public async Task<ExaminationResponse> GetAsync(Guid appointmentId, CancellationToken ct = default) =>
        (await LoadAsync(appointmentId, ct)).ToResponse();

    // ------------------------------------------------------------------ patch

    public async Task<ExaminationResponse> PatchAsync(
        Guid appointmentId, PatchExaminationRequest request, CancellationToken ct = default)
    {
        var examination = await LoadAsync(appointmentId, ct);

        // ASSUMPTION: MedicalReport has ExaminationId and Status (ReportStatus.Signed). Check MedicalReport.cs.
        if (await reports.ExistByAsync(r => r.ExaminationId == examination.Id && r.Status == ReportStatus.Signed, ct))
            throw new ConflictException("A signed report exists for this examination, so it can no longer be edited.");

        var changed = new List<string>();
        string? oldCode = null;

        if (request.Findings is not null)
        {
            var findings = request.Findings.Trim();
            if (findings.Length == 0) throw new ValidationException("findings", "Findings cannot be empty.");
            if (findings != examination.Findings)
            {
                examination.Findings = findings;
                changed.Add("findings");
            }
        }

        if (request.Icd10Code is not null)
        {
            var code = NormalizeCode(request.Icd10Code);
            await EnsureCodeExistsAsync(code, ct);
            if (code != examination.Icd10Code)
            {
                oldCode = examination.Icd10Code;
                examination.Icd10Code = code;
                changed.Add("icd10_code");
            }
        }

        if (changed.Count == 0) return examination.ToResponse();           // nothing to save

        var actorId = await GetCurrentUserIdAsync(ct);
        // clinical text is not copied into the audit log, only which fields changed
        await audit.LogAsync(actorId, "examination_patch", "examination", examination.Id,
            new { changed, icd10_from = oldCode, icd10_to = oldCode is null ? null : examination.Icd10Code }, ct);
        await unitOfWork.SaveChangesAsync(ct);

        return examination.ToResponse();
    }

    // ------------------------------------------------------------------ helpers

    private async Task<Examination> LoadAsync(Guid appointmentId, CancellationToken ct)
    {
        var examination = await examinations.GetByAsync(
            e => e.Appointment.Guid == appointmentId, q => q.Include(e => e.Appointment), ct);
        if (examination is not null) return examination;

        throw await appointments.ExistByAsync(a => a.Guid == appointmentId, ct)
            ? new NotFoundException("Examination not found.")
            : new NotFoundException("Appointment not found.");
    }

    private static string NormalizeCode(string code) => code.Trim().ToUpperInvariant();

    private async Task EnsureCodeExistsAsync(string code, CancellationToken ct)
    {
        if (!await icdCodes.ExistByAsync(c => c.Code == code, ct))
            throw new ValidationException("icd10_code", "Unknown ICD-10 code.");
    }

    private async Task<int> GetCurrentUserIdAsync(CancellationToken ct)
    {
        var guid = currentUser.UserGuid;
        var user = await users.GetByAsync(u => u.Guid == guid, ct)
            ?? throw new UnauthorizedException("Account not found or deactivated.");
        return user.Id;
    }
}