using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Hemodialysis;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

[ApiController]
[Route("api/v1/dialysis-sessions")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
[ProducesResponseType(StatusCodes.Status404NotFound)]
[ProducesResponseType(StatusCodes.Status409Conflict)]
[ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
public class DialysisSessionsController(IDialysisSessionsService sessionsService) : ControllerBase
{
    [HttpGet]
    [Authorize(Roles = "Doctor,Nurse,Receptionist")]
    public async Task<ActionResult<ApiResponse<PagedResult<object>>>> List(
        [FromQuery] SessionListQuery query, CancellationToken ct) =>
        Ok(ApiResponse<PagedResult<object>>.SuccessResponse(await sessionsService.GetSessionsAsync(query, ct)));

    [HttpGet("today")]
    [Authorize(Roles = "Doctor,Nurse,Receptionist")]
    public async Task<ActionResult<ApiResponse<PagedResult<object>>>> Today(
        [FromQuery] DateQuery query, CancellationToken ct) =>
        Ok(ApiResponse<PagedResult<object>>.SuccessResponse(await sessionsService.GetTodayAsync(query, ct)));

    [HttpGet("{sessionId:guid}")]
    [Authorize(Roles = "Doctor,Nurse")]
    public async Task<ActionResult<ApiResponse<SessionResponse>>> Get(Guid sessionId, CancellationToken ct) =>
        Ok(ApiResponse<SessionResponse>.SuccessResponse(await sessionsService.GetSessionAsync(sessionId, ct)));

    [HttpPost("{sessionId:guid}/start")]
    [Authorize(Roles = "Nurse")]
    public async Task<ActionResult<ApiResponse<SessionResponse>>> Start(Guid sessionId, CancellationToken ct) =>
        Ok(ApiResponse<SessionResponse>.SuccessResponse(await sessionsService.StartAsync(sessionId, ct), "Session started."));

    [HttpPatch("{sessionId:guid}/record")]
    [HttpPatch("{sessionId:guid}")]                          // the frontend calls this one
    [Authorize(Roles = "Nurse")]
    public async Task<ActionResult<ApiResponse<SessionResponse>>> Record(
        Guid sessionId, [FromBody] RecordVitalsRequest request, CancellationToken ct) =>
        Ok(ApiResponse<SessionResponse>.SuccessResponse(await sessionsService.RecordAsync(sessionId, request, ct), "Measurements saved."));

    [HttpPost("{sessionId:guid}/complete")]
    [Authorize(Roles = "Nurse")]
    public async Task<ActionResult<ApiResponse<SessionResponse>>> Complete(Guid sessionId, CancellationToken ct) =>
        Ok(ApiResponse<SessionResponse>.SuccessResponse(await sessionsService.CompleteAsync(sessionId, ct), "Session completed."));

    [HttpPost("{sessionId:guid}/missed")]
    [HttpPost("{sessionId:guid}/miss")]                      // the frontend calls this one
    [Authorize(Roles = "Nurse")]
    public async Task<ActionResult<ApiResponse<SessionResponse>>> Missed(
        Guid sessionId, [FromBody] MissedSessionRequest request, CancellationToken ct) =>
        Ok(ApiResponse<SessionResponse>.SuccessResponse(await sessionsService.MarkMissedAsync(sessionId, request, ct), "Session marked as missed."));

    [HttpPost("{sessionId:guid}/cancel")]
    [Authorize(Roles = "Receptionist")]
    public async Task<ActionResult<ApiResponse<object>>> Cancel(
        Guid sessionId, [FromBody] CancelSessionRequest request, CancellationToken ct) =>
        Ok(ApiResponse<object>.SuccessResponse(await sessionsService.CancelAsync(sessionId, request, ct), "Session cancelled."));

    [HttpPost("{sessionId:guid}/move")]
    [HttpPost("{sessionId:guid}/move-station")]              // the frontend calls this one
    [Authorize(Roles = "Nurse")]
    public async Task<ActionResult<ApiResponse<SessionResponse>>> Move(
        Guid sessionId, [FromBody] MoveSessionRequest request, CancellationToken ct) =>
        Ok(ApiResponse<SessionResponse>.SuccessResponse(await sessionsService.MoveAsync(sessionId, request, ct), "Session moved."));
}