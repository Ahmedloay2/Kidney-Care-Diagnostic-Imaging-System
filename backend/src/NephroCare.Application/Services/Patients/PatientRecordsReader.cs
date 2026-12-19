using Microsoft.EntityFrameworkCore;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Patients;
using NephroCare.Application.Interfaces.Patients;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services.Patients;

/// <summary>
/// Read-only queries over other modules' tables for one patient (internal patient id).
/// Shared by the chart and the /me portal so both apply the same visibility rules.
/// </summary>
public sealed class PatientRecordsReader(
    IRepository<Appointment> appointments,
    IRepository<Prescription> prescriptions,
    IRepository<ImagingStudy> studies,
    IRepository<MedicalReport> reports,
    IRepository<Invoice> invoices,
    IRepository<DialysisPlan> plans,
    IRepository<DialysisSession> sessions,
    IRepository<AuditLog> auditLogs,
    IPatientMapper patientMapper) : IPatientRecordsReader
{
    public async Task<(List<PatientAppointmentItem> Items, int Total)> AppointmentsAsync(
        int patientId, int page, int pageSize, CancellationToken ct)
    {
        var (rows, total) = await appointments.GetPageAsync(
            a => a.PatientId == patientId,
            q => q.OrderByDescending(a => a.ScheduledAt).ThenByDescending(a => a.Id),
            page, pageSize,
            q => q.Include(a => a.Doctor).ThenInclude(d => d.User), ct);
        return (rows.Select(a => patientMapper.ToItem(a)).ToList(), total);
    }

    public async Task<(List<PatientPrescriptionItem> Items, int Total)> PrescriptionsAsync(
        int patientId, int page, int pageSize, CancellationToken ct)
    {
        var (rows, total) = await prescriptions.GetPageAsync(
            p => p.PatientId == patientId,
            q => q.OrderByDescending(p => p.StartDate).ThenByDescending(p => p.Id),
            page, pageSize,
            q => q.Include(p => p.Doctor).ThenInclude(d => d.User), ct);
        return (rows.Select(p => patientMapper.ToItem(p)).ToList(), total);
    }

    public async Task<(List<PatientStudyItem> Items, int Total)> StudiesAsync(
        int patientId, bool reportedOnly, int page, int pageSize, CancellationToken ct)
    {
        var (rows, total) = await studies.GetPageAsync(
            s => s.PatientId == patientId && (!reportedOnly || s.Status == StudyStatus.Reported),
            q => q.OrderByDescending(s => s.StudyDate).ThenByDescending(s => s.Id),
            page, pageSize,
            q => q.Include(s => s.Appointment), ct);
        return (rows.Select(s => patientMapper.ToItem(s)).ToList(), total);
    }

    public async Task<(List<PatientReportItem> Items, int Total)> ReportsAsync(
        int patientId, bool signedOnly, int page, int pageSize, CancellationToken ct)
    {
        var (rows, total) = await reports.GetPageAsync(
            r => r.PatientId == patientId && (!signedOnly || r.Status == ReportStatus.Signed),
            q => q.OrderByDescending(r => r.SignedAt ?? r.CreatedAt).ThenByDescending(r => r.Id),
            page, pageSize,
            q => q.Include(r => r.Author).ThenInclude(a => a.User).Include(r => r.Study!), ct);
        return (rows.Select(r => patientMapper.ToItem(r)).ToList(), total);
    }

    public async Task<(List<PatientInvoiceItem> Items, int Total)> InvoicesAsync(
        int patientId, int page, int pageSize, CancellationToken ct)
    {
        var (rows, total) = await invoices.GetPageAsync(
            i => i.PatientId == patientId,
            q => q.OrderByDescending(i => i.IssuedAt).ThenByDescending(i => i.Id),
            page, pageSize, cancellationToken: ct);
        return (rows.Select(i => patientMapper.ToItem(i)).ToList(), total);
    }

    public async Task<PatientDialysisPlanItem?> ActivePlanAsync(int patientId, CancellationToken ct)
    {
        var plan = await plans.GetByAsync(p => p.PatientId == patientId && p.Status == PlanStatus.Active, ct);
        return plan is null ? null : patientMapper.ToItem(plan);
    }

    /// <summary>Sessions of all the patient's plans, newest date first. Cancelled sessions are hidden.</summary>
    public async Task<(List<PatientDialysisSessionItem> Items, int Total)> SessionsAsync(
        int patientId, int page, int pageSize, CancellationToken ct)
    {
        var (rows, total) = await sessions.GetPageAsync(
            s => s.Plan.PatientId == patientId && s.Status != SessionStatus.Cancelled,
            q => q.OrderByDescending(s => s.SessionDate).ThenByDescending(s => s.Shift),
            page, pageSize,
            q => q.Include(s => s.Plan).Include(s => s.Station), ct);
        return (rows.Select(s => patientMapper.ToItem(s)).ToList(), total);
    }

    /// <summary>
    /// Banner when the patient has no active plan and their latest plan was stopped by the
    /// automatic missed-sessions rule (audited by Hemodialysis as a system action).
    /// </summary>
    public async Task<AutoStopBanner?> AutoStopBannerAsync(int patientId, CancellationToken ct)
    {
        var latest = await plans.GetPagedDescendingAsync(p => p.PatientId == patientId, p => p.Id, 1,
            cancellationToken: ct);
        var plan = latest.FirstOrDefault();
        if (plan is null || plan.Status != PlanStatus.Stopped) return null;

        var log = (await auditLogs.GetPagedDescendingAsync(
                l => l.Action == AuditActions.DialysisPlanAutoStop && l.Entity == "dialysis_plan" && l.EntityId == plan.Id,
                l => l.CreatedAt, 1, cancellationToken: ct))
            .FirstOrDefault();
        if (log is null) return null;

        return new AutoStopBanner
        {
            PlanId = plan.Guid,
            StoppedAt = log.CreatedAt,
            Message = "Dialysis plan was stopped automatically after consecutive missed sessions."
        };
    }
}
