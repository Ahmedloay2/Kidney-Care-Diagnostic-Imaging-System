using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Examinations;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

[ApiController]
[Route("api/v1/appointments/{appointmentId:guid}/examination")]
[Authorize(Roles = "Doctor")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class ExaminationsController(IExaminationsService examinationsService) : ControllerBase
{
    [HttpPost]
    [ProducesResponseType<ApiResponse<ExaminationResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<ExaminationResponse>>> Create(
        Guid appointmentId, [FromBody] CreateExaminationRequest request, CancellationToken ct)
    {
        var result = await examinationsService.CreateAsync(appointmentId, request, ct);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<ExaminationResponse>.SuccessResponse(result, "Examination recorded.", StatusCodes.Status201Created));
    }

    [HttpGet]
    [ProducesResponseType<ApiResponse<ExaminationResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<ExaminationResponse>>> Get(Guid appointmentId, CancellationToken ct) =>
        Ok(ApiResponse<ExaminationResponse>.SuccessResponse(await examinationsService.GetAsync(appointmentId, ct)));

    [HttpPatch]
    [ProducesResponseType<ApiResponse<ExaminationResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<ExaminationResponse>>> Patch(
        Guid appointmentId, [FromBody] PatchExaminationRequest request, CancellationToken ct) =>
        Ok(ApiResponse<ExaminationResponse>.SuccessResponse(
            await examinationsService.PatchAsync(appointmentId, request, ct), "Examination updated."));
}