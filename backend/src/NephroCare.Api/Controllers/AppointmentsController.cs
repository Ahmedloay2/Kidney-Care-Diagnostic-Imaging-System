using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Appointments;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

[ApiController]
[Route("api/v1/appointments")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class AppointmentsController(IAppointmentsService appointmentsService) : ControllerBase
{
    [HttpPost]
    [Authorize(Roles = "Receptionist")]
    [ProducesResponseType<ApiResponse<AppointmentResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<AppointmentResponse>>> Book(
        [FromBody] CreateAppointmentRequest request, CancellationToken ct)
    {
        var result = await appointmentsService.BookAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<AppointmentResponse>.SuccessResponse(result, "Appointment booked.", StatusCodes.Status201Created));
    }
}