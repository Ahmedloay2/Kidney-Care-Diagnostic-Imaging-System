using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using NephroCare.Application.DTOs.Reports;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.Hl7;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Application.Mappers.Mappings;
using NephroCare.Application.Services.Reports;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services;

public class ReportsService(
    IRepository<MedicalReport> reports,
    IRepository<Patient> patients,
    IRepository<Staff> staff,
    IRepository<AppUser> users,
    IRepository<Examination> examinations,
    IRepository<ImagingStudy> studies,
    IRepository<Appointment> appointments,
    IRepository<CdssResult> cdssResults,
    IRepository<DialysisSession> sessions,
    IRepository<DialysisPlan> plans,
    IReportTransitions reportTransitions,
    IAppointmentTransitions appointmentTransitions,
    IHl7Outbox hl7Outbox,
    IPdfRenderer pdfRenderer,
    IClock clock,
    IUnitOfWork unitOfWork,
    ICurrentUserService currentUser,
    IAuditService audit,
    IReportMapper reportMapper,
    IPatientMapper patientMapper) : IReportsService
{
    private const string TypeError = "Type must be examination, radiology or dialysis_summary.";
    private const string StatusError = "Status must be draft, signed or voided.";
    private const string LinkError = "The linked record does not match the report type.";

    private static readonly Func<IQueryable<MedicalReport>, IIncludableQueryable<MedicalReport, object>> Full =
        q => q.Include(r => r.Patient).ThenInclude(p => p.User)
              .Include(r => r.Author).ThenInclude(a => a.User)
              .Include(r => r.Study!)
              .Include(r => r.Examination!).ThenInclude(e => e.Appointment);

    // ------------------------------------------------------------------ create (REP-01, REP-05)

    public async Task<ReportResponse> CreateAsync(CreateReportRequest request, CancellationToken ct = default)
    {
        if (!TryParseType(request.Type, out var type)) throw new ValidationException("type", TypeError);

        var patient = await patients.GetByAsync(p => p.User.Guid == request.PatientId, ct)
            ?? throw new NotFoundException("Patient not found.");
        var author = await GetCurrentDoctorAsync(ct);

        var report = new MedicalReport
        {
            PatientId = patient.Id,
            AuthorId = author.Id,
            Type = type,
            Status = ReportStatus.Draft,
            Impression = request.Impression?.Trim() ?? string.Empty
        };

        switch (type)
        {
            case ReportType.Examination:
            {
                RequireOnly(request, examination: true);
                var examination = await examinations.GetByAsync(e => e.Id == request.ExaminationId,
                        q => q.Include(e => e.Appointment), ct)
                    ?? throw new NotFoundException("Examination not found.");
                if (examination.Appointment.PatientId != patient.Id)
                    throw new ValidationException("examination_id", "The examination belongs to another patient.");
                if (await reports.ExistByAsync(r => r.ExaminationId == examination.Id
                        && (r.Status == ReportStatus.Draft || r.Status == ReportStatus.Signed), ct))
                    throw new ConflictException("A draft or signed report already exists for this examination.");
                report.ExaminationId = examination.Id;
                break;
            }
            case ReportType.Radiology:
            {
                RequireOnly(request, study: true);
                var uid = request.StudyUid!.Trim();
                var study = await studies.GetByAsync(s => s.StudyInstanceUid == uid, ct)
                    ?? throw new NotFoundException("Study not found.");
                if (study.PatientId != patient.Id)
                    throw new ValidationException("study_uid", "The study belongs to another patient.");
                if (await reports.ExistByAsync(r => r.StudyId == study.Id
                        && (r.Status == ReportStatus.Draft || r.Status == ReportStatus.Signed), ct))
                    throw new ConflictException("A draft or signed report already exists for this study.");
                report.StudyId = study.Id;
                break;
            }
            case ReportType.DialysisSummary:
            {
                RequireOnly(request, dates: true);
                var from = request.DateFrom!.Value;
                var to = request.DateTo!.Value;
                if (from > to) throw new ValidationException("date_to", "date_to must be on or after date_from.");

                var history = await sessions.GetAllAsync(
                    s => s.Plan.PatientId == patient.Id && s.SessionDate <= to, cancellationToken: ct);
                var plan = await plans.GetByAsync(p => p.PatientId == patient.Id && p.Status == PlanStatus.Active, ct)
                           ?? (await plans.GetPagedDescendingAsync(p => p.PatientId == patient.Id, p => p.Id, 1,
                               cancellationToken: ct)).FirstOrDefault();

                var summary = DialysisSummaryBuilder.Build(history, from, to, plan?.DryWeightKg);
                report.Impression = report.Impression.Length == 0
                    ? summary
                    : summary + Environment.NewLine + Environment.NewLine + "Impression: " + report.Impression;
                break;
            }
        }

        var actorId = await GetCurrentUserIdAsync(ct);
        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            await reports.AddAsync(report, ct);
            await unitOfWork.SaveChangesAsync(ct);                       // unique index rejects a second live report
            await audit.LogAsync(actorId, "report_create", "medical_report", report.Id,
                new { report_id = report.Guid, type = type.ToString() }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return await ToResponseAsync(await LoadAsync(report.Guid, ct), ct);
    }

    // ------------------------------------------------------------------ lists (REP-04)

    public async Task<PagedResult<ReportResponse>> ListAsync(ReportListQuery query, CancellationToken ct = default)
    {
        ReportType? type = null;
        if (!string.IsNullOrWhiteSpace(query.Type))
        {
            if (!TryParseType(query.Type, out var t)) throw new ValidationException("type", TypeError);
            type = t;
        }
        ReportStatus? status = null;
        if (!string.IsNullOrWhiteSpace(query.Status))
        {
            if (!TryParseEnum<ReportStatus>(query.Status, out var s)) throw new ValidationException("status", StatusError);
            status = s;
        }
        var patientGuid = query.Patient;

        var (items, total) = await reports.GetPageAsync(
            r => (patientGuid == null || r.Patient.User.Guid == patientGuid)
                 && (type == null || r.Type == type)
                 && (status == null || r.Status == status),
            q => q.OrderByDescending(r => r.CreatedAt).ThenByDescending(r => r.Id),
            query.Page, query.PageSize, Full, ct);

        // lists leave out AI volumes (one extra query per row); GET /reports/{id} includes them
        return new PagedResult<ReportResponse>(items.Select(r => reportMapper.ToResponse(r)).ToList(), total);
    }

    public async Task<List<ReportResponse>> ListForPatientAsync(Guid patientUserId, CancellationToken ct = default)
    {
        if (!await patients.ExistByAsync(p => p.User.Guid == patientUserId, ct))
            throw new NotFoundException("Patient not found.");

        var items = await reports.GetPagedDescendingAsync(
            r => r.Patient.User.Guid == patientUserId, r => r.CreatedAt, 500, Full, ct);
        return items.Select(r => reportMapper.ToResponse(r)).ToList();
    }

    // ------------------------------------------------------------------ read (REP-04)

    public async Task<ReportResponse> GetAsync(Guid reportId, CancellationToken ct = default)
    {
        var report = await LoadVisibleAsync(reportId, ct);

        var actorId = await GetCurrentUserIdAsync(ct);
        await audit.LogAsync(actorId, "report_read", "medical_report", report.Id, null, ct);
        await unitOfWork.SaveChangesAsync(ct);

        return await ToResponseAsync(report, ct);
    }

    // ------------------------------------------------------------------ edit draft

    public async Task<ReportResponse> PatchAsync(Guid reportId, PatchReportRequest request, CancellationToken ct = default)
    {
        var report = await LoadAsync(reportId, ct);
        EnsureAuthor(report);
        if (report.Status != ReportStatus.Draft)
            throw new ConflictException("Only a draft report can be edited.");

        var impression = request.Impression?.Trim() ?? string.Empty;
        if (impression.Length == 0) throw new ValidationException("impression", "Impression cannot be empty.");

        var actorId = await GetCurrentUserIdAsync(ct);
        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            if (!await reportTransitions.TryUpdateDraftImpressionAsync(report, impression, ct))
                throw new ConflictException("Only a draft report can be edited.");
            await audit.LogAsync(actorId, "report_update", "medical_report", report.Id, null, ct);   // no clinical text in the log
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return await ToResponseAsync(report, ct);
    }

    // ------------------------------------------------------------------ sign (REP-03)

    public async Task<ReportResponse> SignAsync(Guid reportId, CancellationToken ct = default)
    {
        var report = await LoadAsync(reportId, ct);
        EnsureAuthor(report);
        if (report.Status != ReportStatus.Draft)
            throw new ConflictException("Only a draft report can be signed.");
        if (string.IsNullOrWhiteSpace(report.Impression))
            throw new ValidationException("impression", "Write an impression before signing.");

        var acceptedAi = report.Type == ReportType.Radiology ? await AcceptedAiAsync(report.StudyId, ct) : null;
        var signedAt = clock.UtcNow;
        var actorId = await GetCurrentUserIdAsync(ct);

        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            // guarded draft -> signed: of two simultaneous requests only one gets here
            if (!await reportTransitions.TryTransitionAsync(report, [ReportStatus.Draft], ReportStatus.Signed, signedAt, ct))
                throw new ConflictException("The report is no longer a draft. Reload and try again.");

            if (report.Type == ReportType.Radiology && report.StudyId is int studyId)
            {
                var study = await studies.GetByAsync(s => s.Id == studyId, ct)
                    ?? throw new NotFoundException("Study not found.");
                var appointment = await appointments.GetByAsync(a => a.Id == study.AppointmentId, ct)
                    ?? throw new NotFoundException("Appointment not found.");

                // the CT read is completed by signing, from booked or checked_in (check-in is optional)
                if (appointment.Status != AppointmentStatus.Completed
                    && !await appointmentTransitions.TryTransitionAsync(appointment,
                        [AppointmentStatus.Booked, AppointmentStatus.CheckedIn], AppointmentStatus.Completed, ct))
                    throw new ConflictException("The CT read appointment cannot be completed from its current status.");

                study.Status = StudyStatus.Reported;
            }

            await hl7Outbox.EnqueueAsync(new ReportHl7Event(
                report.Guid, report.PatientId, ApiName(report.Type), signedAt, report.Impression,
                acceptedAi is null ? null
                    : new ReportAiVolumes(acceptedAi.LeftKidneyVolumeMl, acceptedAi.RightKidneyVolumeMl,
                        acceptedAi.TumorVolumeMl, acceptedAi.TumorDetected)), ct);

            await audit.LogAsync(actorId, "report_sign", "medical_report", report.Id,
                new { report_id = report.Guid, type = report.Type.ToString() }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return reportMapper.ToResponse(report, acceptedAi);
    }

    // ------------------------------------------------------------------ void (REP-07)

    public async Task<ReportResponse> VoidAsync(Guid reportId, CancellationToken ct = default)
    {
        var report = await LoadAsync(reportId, ct);
        EnsureAuthor(report);
        if (report.Status == ReportStatus.Voided)
            throw new ConflictException("The report is already voided.");

        var wasSigned = report.Status == ReportStatus.Signed;
        var actorId = await GetCurrentUserIdAsync(ct);

        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            // move only from the status we read, so the study rollback below matches what was voided
            if (!await reportTransitions.TryTransitionAsync(report, [wasSigned ? ReportStatus.Signed : ReportStatus.Draft],
                    ReportStatus.Voided, cancellationToken: ct))
                throw new ConflictException("The report was changed by someone else. Reload and try again.");

            // a voided signed radiology report returns the study and lifts the AI freeze; the appointment stays completed
            if (wasSigned && report.Type == ReportType.Radiology && report.StudyId is int studyId)
            {
                var study = await studies.GetByAsync(s => s.Id == studyId, ct)
                    ?? throw new NotFoundException("Study not found.");
                var hasAiResult = await cdssResults.ExistByAsync(c => c.StudyId == studyId && c.Status == CdssStatus.Done, ct);
                study.Status = hasAiResult ? StudyStatus.AiProcessed : StudyStatus.Received;
            }

            await audit.LogAsync(actorId, "report_void", "medical_report", report.Id,
                new { report_id = report.Guid, was_signed = wasSigned }, ct);   // voids are not sent over HL7
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return await ToResponseAsync(report, ct);
    }

    // ------------------------------------------------------------------ pdf (REP-06)

    public async Task<(byte[] Content, string FileName)> GetPdfAsync(Guid reportId, CancellationToken ct = default)
    {
        var report = await LoadVisibleAsync(reportId, ct);
        var response = await ToResponseAsync(report, ct);
        var p = report.Patient;
        var pdf = pdfRenderer.RenderReport(response,
            new ReportPdfPatient(p.FullName, p.NationalId, p.DateOfBirth, patientMapper.ToApiName(p.Gender)));

        var actorId = await GetCurrentUserIdAsync(ct);
        await audit.LogAsync(actorId, "report_read", "medical_report", report.Id, new { format = "pdf" }, ct);
        await unitOfWork.SaveChangesAsync(ct);

        return (pdf, $"report-{report.Guid}.pdf");
    }

    // ------------------------------------------------------------------ helpers

    private async Task<MedicalReport> LoadAsync(Guid reportId, CancellationToken ct) =>
        await reports.GetByAsync(r => r.Guid == reportId, Full, ct)
        ?? throw new NotFoundException("Report not found.");

    /// <summary>Doctors see every report; a patient only their own signed ones (anything else is 404).</summary>
    private async Task<MedicalReport> LoadVisibleAsync(Guid reportId, CancellationToken ct)
    {
        var report = await LoadAsync(reportId, ct);
        if (IsPatient() && (report.Patient.User.Guid != currentUser.UserGuid || report.Status != ReportStatus.Signed))
            throw new NotFoundException("Report not found.");
        return report;
    }

    private async Task<ReportResponse> ToResponseAsync(MedicalReport report, CancellationToken ct) =>
        reportMapper.ToResponse(report,
            report.Type == ReportType.Radiology ? await AcceptedAiAsync(report.StudyId, ct) : null);

    /// <summary>The study's most recently accepted, finished AI result (REP-02), or null.</summary>
    private async Task<CdssResult?> AcceptedAiAsync(int? studyId, CancellationToken ct)
    {
        if (studyId is null) return null;
        var rows = await cdssResults.GetPagedDescendingAsync(
            c => c.StudyId == studyId && c.Status == CdssStatus.Done && c.ReviewStatus == ReviewStatus.Accepted,
            c => c.ReviewedAt, 1, cancellationToken: ct);
        return rows.FirstOrDefault();
    }

    private void EnsureAuthor(MedicalReport report)
    {
        if (report.Author.User.Guid != currentUser.UserGuid)
            throw new ForbiddenException("Only the author of the report can do this.");
    }

    private bool IsPatient() => string.Equals(currentUser.Role, nameof(Role.Patient), StringComparison.OrdinalIgnoreCase);

    private async Task<Staff> GetCurrentDoctorAsync(CancellationToken ct)
    {
        var guid = currentUser.UserGuid;
        return await staff.GetByAsync(s => s.User.Guid == guid && s.StaffType == StaffType.Doctor, ct)
            ?? throw new ForbiddenException("Only a doctor can write reports.");
    }

    private async Task<int> GetCurrentUserIdAsync(CancellationToken ct)
    {
        var guid = currentUser.UserGuid;
        var user = await users.GetByAsync(u => u.Guid == guid, ct)
            ?? throw new UnauthorizedException("Account not found or deactivated.");
        return user.Id;
    }

    /// <summary>Each type takes exactly its own link: examination_id, study_uid, or the date range.</summary>
    private static void RequireOnly(CreateReportRequest r, bool examination = false, bool study = false, bool dates = false)
    {
        var errors = new Dictionary<string, string[]>();

        if (examination && r.ExaminationId is null) errors["examination_id"] = ["examination_id is required for an examination report."];
        if (!examination && r.ExaminationId is not null) errors["examination_id"] = [LinkError];

        if (study && string.IsNullOrWhiteSpace(r.StudyUid)) errors["study_uid"] = ["study_uid is required for a radiology report."];
        if (!study && !string.IsNullOrWhiteSpace(r.StudyUid)) errors["study_uid"] = [LinkError];

        if (dates && (r.DateFrom is null || r.DateTo is null))
            errors["date_range"] = ["date_from and date_to are required for a dialysis summary."];
        if (!dates && (r.DateFrom is not null || r.DateTo is not null)) errors["date_range"] = [LinkError];

        if (errors.Count > 0) throw new ValidationException(errors);
    }

    private static bool TryParseType(string? value, out ReportType type) =>
        TryParseEnum(value?.Replace("_", ""), out type);

    private static bool TryParseEnum<T>(string? value, out T result) where T : struct, Enum
    {
        result = default;
        var name = Enum.GetNames<T>().FirstOrDefault(n =>
            string.Equals(n, value?.Trim(), StringComparison.OrdinalIgnoreCase));      // names only, "1" is rejected
        return name is not null && Enum.TryParse(name, out result);
    }

    private static string ApiName(ReportType type) => type switch
    {
        ReportType.DialysisSummary => "dialysis_summary",
        _ => type.ToString().ToLowerInvariant()
    };
}
