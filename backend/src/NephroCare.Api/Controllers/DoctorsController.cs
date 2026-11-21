using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Doctors;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

[ApiController]
[Route("api/v1/doctors")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class DoctorsController(IDoctorsService doctorsService) : ControllerBase
{
    [HttpGet]
    [Authorize(Roles = "Receptionist,Doctor,Admin")]
    [ProducesResponseType<ApiResponse<List<DoctorResponse>>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<List<DoctorResponse>>>> GetDoctors(CancellationToken ct) =>
        Ok(ApiResponse<List<DoctorResponse>>.SuccessResponse(await doctorsService.GetDoctorsAsync(ct)));

    [HttpGet("{doctorId:guid}/slots")]
    [Authorize(Roles = "Receptionist")]
    [ProducesResponseType<ApiResponse<SlotsResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<SlotsResponse>>> GetSlots(
        Guid doctorId, [FromQuery] SlotsQuery query, CancellationToken ct) =>
        Ok(ApiResponse<SlotsResponse>.SuccessResponse(await doctorsService.GetSlotsAsync(doctorId, query, ct)));
}