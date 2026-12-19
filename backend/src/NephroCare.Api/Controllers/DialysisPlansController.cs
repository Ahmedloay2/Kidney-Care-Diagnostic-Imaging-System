using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Hemodialysis;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

[ApiController]
[Route("api/v1/dialysis-plans")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
[ProducesResponseType(StatusCodes.Status404NotFound)]
[ProducesResponseType(StatusCodes.Status409Conflict)]
[ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
public class DialysisPlansController(IDialysisPlansService plansService) : ControllerBase
{
    [HttpGet]
    [Authorize(Roles = "Doctor,Nurse,Receptionist")]
    public async Task<ActionResult<ApiResponse<PagedResult<PlanResponse>>>> GetPlans(
        [FromQuery] PlanListQuery query, CancellationToken ct) =>
        Ok(ApiResponse<PagedResult<PlanResponse>>.SuccessResponse(await plansService.GetPlansAsync(query, ct)));

    [HttpGet("{planId:guid}")]
    [Authorize(Roles = "Doctor,Nurse")]
    public async Task<ActionResult<ApiResponse<PlanDetailResponse>>> GetPlan(Guid planId, CancellationToken ct) =>
        Ok(ApiResponse<PlanDetailResponse>.SuccessResponse(await plansService.GetPlanAsync(planId, ct)));

    [HttpPost]
    [Authorize(Roles = "Doctor")]
    [ProducesResponseType<ApiResponse<PlanCreatedResponse>>(StatusCodes.Status201Created)]
    public async Task<ActionResult<ApiResponse<PlanCreatedResponse>>> Create(
        [FromBody] CreatePlanRequest request, CancellationToken ct)
    {
        var result = await plansService.CreateAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<PlanCreatedResponse>.SuccessResponse(result, "Dialysis plan created.", StatusCodes.Status201Created));
    }

    [HttpPatch("{planId:guid}")]
    [Authorize(Roles = "Doctor")]
    public async Task<ActionResult<ApiResponse<PlanResponse>>> Patch(
        Guid planId, [FromBody] PatchPlanRequest request, CancellationToken ct) =>
        Ok(ApiResponse<PlanResponse>.SuccessResponse(await plansService.PatchAsync(planId, request, ct), "Dialysis plan updated."));

    [HttpPost("{planId:guid}/stop")]
    [Authorize(Roles = "Doctor")]
    public async Task<ActionResult<ApiResponse<PlanResponse>>> Stop(Guid planId, CancellationToken ct) =>
        Ok(ApiResponse<PlanResponse>.SuccessResponse(await plansService.StopAsync(planId, ct), "Dialysis plan stopped."));

    [HttpPost("{planId:guid}/generate-sessions")]
    [Authorize(Roles = "Doctor,Receptionist")]
    public async Task<ActionResult<ApiResponse<GenerateSessionsResponse>>> Generate(Guid planId, CancellationToken ct) =>
        Ok(ApiResponse<GenerateSessionsResponse>.SuccessResponse(await plansService.GenerateSessionsAsync(planId, ct)));

    [HttpPost("{planId:guid}/sessions")]
    [Authorize(Roles = "Doctor,Receptionist")]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status201Created)]
    public async Task<ActionResult<ApiResponse<object>>> AddMakeup(
        Guid planId, [FromBody] MakeupSessionRequest request, CancellationToken ct)
    {
        var result = await plansService.AddMakeupSessionAsync(planId, request, ct);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<object>.SuccessResponse(result, "Make-up session scheduled.", StatusCodes.Status201Created));
    }

    [HttpGet("~/api/v1/patients/{patientId:guid}/dialysis-summary")]
    [Authorize(Roles = "Doctor,Nurse")]
    public async Task<ActionResult<ApiResponse<DialysisSummaryResponse>>> GetPatientSummary(Guid patientId, CancellationToken ct) =>
        Ok(ApiResponse<DialysisSummaryResponse>.SuccessResponse(await plansService.GetPatientSummaryAsync(patientId, ct)));
}