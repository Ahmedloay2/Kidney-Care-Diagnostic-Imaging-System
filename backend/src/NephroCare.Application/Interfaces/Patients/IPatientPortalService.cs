using NephroCare.Application.DTOs.Patients;
using NephroCare.Application.DTOs.Users;

namespace NephroCare.Application.Interfaces.IServices;

/// <summary>Read-only /me endpoints, always scoped to the logged-in patient.</summary>
public interface IPatientPortalService
{
    Task<PagedResult<PatientAppointmentItem>> GetAppointmentsAsync(PagingQuery paging, CancellationToken ct = default);
    Task<PagedResult<PatientReportItem>> GetReportsAsync(PagingQuery paging, CancellationToken ct = default);
    Task<PagedResult<PatientStudyItem>> GetStudiesAsync(PagingQuery paging, CancellationToken ct = default);
    Task<PagedResult<PatientInvoiceItem>> GetInvoicesAsync(PagingQuery paging, CancellationToken ct = default);
    Task<PatientDialysisPage> GetDialysisAsync(PagingQuery paging, CancellationToken ct = default);
    Task<PagedResult<PatientPrescriptionItem>> GetPrescriptionsAsync(PagingQuery paging, CancellationToken ct = default);
}
