using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Prescriptions;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

[ApiController]
[Route("api/v1")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class PrescriptionsController(IPrescriptionsService prescriptionsService) : ControllerBase
{
    [HttpPost("appointments/{appointmentId:guid}/prescriptions")]
    [Authorize(Roles = "Doctor")]
    [ProducesResponseType<ApiResponse<PrescriptionResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<PrescriptionResponse>>> CreateFromAppointment(
        Guid appointmentId, [FromBody] CreatePrescriptionRequest request, CancellationToken ct)
    {
        var result = await prescriptionsService.CreateFromAppointmentAsync(appointmentId, request, ct);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<PrescriptionResponse>.SuccessResponse(result, "Prescription created.", StatusCodes.Status201Created));
    }

    [HttpPost("patients/{userId:guid}/prescriptions")]
    [Authorize(Roles = "Doctor")]
    [ProducesResponseType<ApiResponse<PrescriptionResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<PrescriptionResponse>>> CreateForPatient(
        Guid userId, [FromBody] CreatePrescriptionRequest request, CancellationToken ct)
    {
        var result = await prescriptionsService.CreateForPatientAsync(userId, request, ct);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<PrescriptionResponse>.SuccessResponse(result, "Prescription created.", StatusCodes.Status201Created));
    }

    [HttpPatch("prescriptions/{prescriptionId:int}")]
    [Authorize(Roles = "Doctor")]
    [ProducesResponseType<ApiResponse<PrescriptionResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<PrescriptionResponse>>> Patch(
        int prescriptionId, [FromBody] PatchPrescriptionRequest request, CancellationToken ct) =>
        Ok(ApiResponse<PrescriptionResponse>.SuccessResponse(
            await prescriptionsService.PatchAsync(prescriptionId, request, ct), "Prescription updated."));

    [HttpGet("patients/{userId:guid}/prescriptions")]
    [Authorize(Roles = "Doctor,Nurse")]
    [ProducesResponseType<ApiResponse<List<PrescriptionResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<List<PrescriptionResponse>>>> GetForPatient(Guid userId, CancellationToken ct) =>
        Ok(ApiResponse<List<PrescriptionResponse>>.SuccessResponse(
            await prescriptionsService.GetForPatientAsync(userId, ct)));
}