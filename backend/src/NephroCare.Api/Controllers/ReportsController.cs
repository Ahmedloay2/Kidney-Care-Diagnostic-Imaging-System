using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Reports;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

[ApiController]
[Route("api/v1/reports")]
[Authorize]                                                   // roles are set per action: Doctor, or Doctor + Patient
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class ReportsController(IReportsService reportsService) : ControllerBase
{
    /// <summary>Create a draft (examination, radiology or dialysis summary).</summary>
    [HttpPost]
    [Authorize(Roles = "Doctor")]
    [ProducesResponseType<ApiResponse<ReportResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<ReportResponse>>> Create(
        [FromBody] CreateReportRequest request, CancellationToken ct)
    {
        var result = await reportsService.CreateAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<ReportResponse>.SuccessResponse(result, "Draft report created.", StatusCodes.Status201Created));
    }

    /// <summary>Filters: patient, type, status.</summary>
    [HttpGet]
    [Authorize(Roles = "Doctor")]
    [ProducesResponseType<ApiResponse<PagedResult<ReportResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<PagedResult<ReportResponse>>>> List(
        [FromQuery] ReportListQuery query, CancellationToken ct) =>
        Ok(ApiResponse<PagedResult<ReportResponse>>.SuccessResponse(await reportsService.ListAsync(query, ct)));

    /// <summary>A patient may read only their own signed reports. The read is audited.</summary>
    [HttpGet("{reportId:guid}")]
    [Authorize(Roles = "Doctor,Patient")]
    [ProducesResponseType<ApiResponse<ReportResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<ReportResponse>>> Get(Guid reportId, CancellationToken ct) =>
        Ok(ApiResponse<ReportResponse>.SuccessResponse(await reportsService.GetAsync(reportId, ct)));

    /// <summary>Edit the impression of a draft (author only).</summary>
    [HttpPatch("{reportId:guid}")]
    [Authorize(Roles = "Doctor")]
    [ProducesResponseType<ApiResponse<ReportResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<ReportResponse>>> Patch(
        Guid reportId, [FromBody] PatchReportRequest request, CancellationToken ct) =>
        Ok(ApiResponse<ReportResponse>.SuccessResponse(await reportsService.PatchAsync(reportId, request, ct), "Report updated."));

    /// <summary>Sign and lock (author only). Radiology also completes the CT read and marks the study reported.</summary>
    [HttpPost("{reportId:guid}/sign")]
    [Authorize(Roles = "Doctor")]
    [ProducesResponseType<ApiResponse<ReportResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ApiResponse<ReportResponse>>> Sign(Guid reportId, CancellationToken ct) =>
        Ok(ApiResponse<ReportResponse>.SuccessResponse(await reportsService.SignAsync(reportId, ct), "Report signed."));

    /// <summary>Void a draft or signed report (author only). Not sent over HL7.</summary>
    [HttpPost("{reportId:guid}/void")]
    [Authorize(Roles = "Doctor")]
    [ProducesResponseType<ApiResponse<ReportResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ApiResponse<ReportResponse>>> Void(Guid reportId, CancellationToken ct) =>
        Ok(ApiResponse<ReportResponse>.SuccessResponse(await reportsService.VoidAsync(reportId, ct), "Report voided."));

    [HttpGet("{reportId:guid}/pdf")]
    [Authorize(Roles = "Doctor,Patient")]
    [Produces("application/pdf")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Pdf(Guid reportId, CancellationToken ct)
    {
        var (content, fileName) = await reportsService.GetPdfAsync(reportId, ct);
        return File(content, "application/pdf", fileName);
    }

    /// <summary>A patient's reports for the chart.</summary>
    [HttpGet("/api/v1/patients/{userId:guid}/reports")]
    [Authorize(Roles = "Doctor")]
    [ProducesResponseType<ApiResponse<List<ReportResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<List<ReportResponse>>>> ForPatient(Guid userId, CancellationToken ct) =>
        Ok(ApiResponse<List<ReportResponse>>.SuccessResponse(await reportsService.ListForPatientAsync(userId, ct)));
}
