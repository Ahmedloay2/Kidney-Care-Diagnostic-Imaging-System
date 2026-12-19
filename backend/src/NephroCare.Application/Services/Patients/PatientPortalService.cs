using NephroCare.Application.DTOs.Patients;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Patients;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Services;

/// <summary>Patient portal (PAT-05): own records only, signed reports and reported studies only.</summary>
public class PatientPortalService(
    IRepository<Patient> patients,
    IPatientRecordsReader records,
    ICurrentUserService currentUser) : IPatientPortalService
{
    public async Task<PagedResult<PatientAppointmentItem>> GetAppointmentsAsync(PagingQuery paging, CancellationToken ct = default)
    {
        var (items, total) = await records.AppointmentsAsync(await CurrentPatientIdAsync(ct), paging.Page, paging.PageSize, ct);
        return new PagedResult<PatientAppointmentItem>(items, total);
    }

    public async Task<PagedResult<PatientReportItem>> GetReportsAsync(PagingQuery paging, CancellationToken ct = default)
    {
        var (items, total) = await records.ReportsAsync(await CurrentPatientIdAsync(ct), signedOnly: true,
            paging.Page, paging.PageSize, ct);
        return new PagedResult<PatientReportItem>(items, total);
    }

    public async Task<PagedResult<PatientStudyItem>> GetStudiesAsync(PagingQuery paging, CancellationToken ct = default)
    {
        var (items, total) = await records.StudiesAsync(await CurrentPatientIdAsync(ct), reportedOnly: true,
            paging.Page, paging.PageSize, ct);
        return new PagedResult<PatientStudyItem>(items, total);
    }

    public async Task<PagedResult<PatientInvoiceItem>> GetInvoicesAsync(PagingQuery paging, CancellationToken ct = default)
    {
        var (items, total) = await records.InvoicesAsync(await CurrentPatientIdAsync(ct), paging.Page, paging.PageSize, ct);
        return new PagedResult<PatientInvoiceItem>(items, total);
    }

    public async Task<PatientDialysisPage> GetDialysisAsync(PagingQuery paging, CancellationToken ct = default)
    {
        var patientId = await CurrentPatientIdAsync(ct);
        var activePlan = await records.ActivePlanAsync(patientId, ct);
        var (items, total) = await records.SessionsAsync(patientId, paging.Page, paging.PageSize, ct);
        return new PatientDialysisPage { ActivePlan = activePlan, Items = items, Total = total };
    }

    public async Task<PagedResult<PatientPrescriptionItem>> GetPrescriptionsAsync(PagingQuery paging, CancellationToken ct = default)
    {
        var (items, total) = await records.PrescriptionsAsync(await CurrentPatientIdAsync(ct), paging.Page, paging.PageSize, ct);
        return new PagedResult<PatientPrescriptionItem>(items, total);
    }

    private async Task<int> CurrentPatientIdAsync(CancellationToken ct)
    {
        var guid = currentUser.UserGuid;
        var patient = await patients.GetByAsync(p => p.User.Guid == guid, ct)
            ?? throw new NotFoundException("Patient record not found.");
        return patient.Id;
    }
}
