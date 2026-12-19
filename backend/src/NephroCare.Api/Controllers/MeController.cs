using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Patients;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

/// <summary>Patient portal: the logged-in patient's own records, read-only.</summary>
[ApiController]
[Route("api/v1/me")]
[Authorize(Roles = "Patient")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
[ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
public class MeController(IPatientPortalService portal) : ControllerBase
{
    [HttpGet("appointments")]
    [ProducesResponseType<ApiResponse<PagedResult<PatientAppointmentItem>>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<PagedResult<PatientAppointmentItem>>>> Appointments(
        [FromQuery] PagingQuery paging, CancellationToken ct) =>
        Ok(ApiResponse<PagedResult<PatientAppointmentItem>>.SuccessResponse(await portal.GetAppointmentsAsync(paging, ct)));

    /// <summary>Signed reports only.</summary>
    [HttpGet("reports")]
    [ProducesResponseType<ApiResponse<PagedResult<PatientReportItem>>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<PagedResult<PatientReportItem>>>> Reports(
        [FromQuery] PagingQuery paging, CancellationToken ct) =>
        Ok(ApiResponse<PagedResult<PatientReportItem>>.SuccessResponse(await portal.GetReportsAsync(paging, ct)));

    /// <summary>Studies with status reported only.</summary>
    [HttpGet("studies")]
    [ProducesResponseType<ApiResponse<PagedResult<PatientStudyItem>>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<PagedResult<PatientStudyItem>>>> Studies(
        [FromQuery] PagingQuery paging, CancellationToken ct) =>
        Ok(ApiResponse<PagedResult<PatientStudyItem>>.SuccessResponse(await portal.GetStudiesAsync(paging, ct)));

    [HttpGet("invoices")]
    [ProducesResponseType<ApiResponse<PagedResult<PatientInvoiceItem>>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<PagedResult<PatientInvoiceItem>>>> Invoices(
        [FromQuery] PagingQuery paging, CancellationToken ct) =>
        Ok(ApiResponse<PagedResult<PatientInvoiceItem>>.SuccessResponse(await portal.GetInvoicesAsync(paging, ct)));

    /// <summary>Active plan plus a page of sessions (cancelled ones hidden).</summary>
    [HttpGet("dialysis")]
    [ProducesResponseType<ApiResponse<PatientDialysisPage>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<PatientDialysisPage>>> Dialysis(
        [FromQuery] PagingQuery paging, CancellationToken ct) =>
        Ok(ApiResponse<PatientDialysisPage>.SuccessResponse(await portal.GetDialysisAsync(paging, ct)));

    [HttpGet("prescriptions")]
    [ProducesResponseType<ApiResponse<PagedResult<PatientPrescriptionItem>>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<PagedResult<PatientPrescriptionItem>>>> Prescriptions(
        [FromQuery] PagingQuery paging, CancellationToken ct) =>
        Ok(ApiResponse<PagedResult<PatientPrescriptionItem>>.SuccessResponse(await portal.GetPrescriptionsAsync(paging, ct)));
}
