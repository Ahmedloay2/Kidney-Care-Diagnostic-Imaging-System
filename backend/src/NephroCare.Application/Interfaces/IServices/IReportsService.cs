using NephroCare.Application.DTOs.Reports;
using NephroCare.Application.DTOs.Users;

namespace NephroCare.Application.Interfaces.IServices;

public interface IReportsService
{
    Task<ReportResponse> CreateAsync(CreateReportRequest request, CancellationToken ct = default);
    Task<PagedResult<ReportResponse>> ListAsync(ReportListQuery query, CancellationToken ct = default);
    Task<List<ReportResponse>> ListForPatientAsync(Guid patientUserId, CancellationToken ct = default);
    Task<ReportResponse> GetAsync(Guid reportId, CancellationToken ct = default);
    Task<ReportResponse> PatchAsync(Guid reportId, PatchReportRequest request, CancellationToken ct = default);
    Task<ReportResponse> SignAsync(Guid reportId, CancellationToken ct = default);
    Task<ReportResponse> VoidAsync(Guid reportId, CancellationToken ct = default);
    Task<(byte[] Content, string FileName)> GetPdfAsync(Guid reportId, CancellationToken ct = default);
}
