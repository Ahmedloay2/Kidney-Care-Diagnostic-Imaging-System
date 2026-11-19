using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Appointments;
using NephroCare.Application.DTOs.Users;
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

    [HttpGet]
    [Authorize(Roles = "Receptionist,Doctor")]
    [ProducesResponseType<ApiResponse<PagedResult<AppointmentResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<PagedResult<AppointmentResponse>>>> GetAppointments(
        [FromQuery] AppointmentListQuery query, CancellationToken ct) =>
        Ok(ApiResponse<PagedResult<AppointmentResponse>>.SuccessResponse(
            await appointmentsService.GetAppointmentsAsync(query, ct)));

    [HttpGet("{appointmentId:guid}")]
    [Authorize(Roles = "Receptionist,Doctor")]
    [ProducesResponseType<ApiResponse<AppointmentResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<AppointmentResponse>>> GetAppointment(
        Guid appointmentId, CancellationToken ct) =>
        Ok(ApiResponse<AppointmentResponse>.SuccessResponse(
            await appointmentsService.GetAppointmentAsync(appointmentId, ct)));

    [HttpPost("{appointmentId:guid}/check-in")]
    [Authorize(Roles = "Receptionist")]
    [ProducesResponseType<ApiResponse<AppointmentResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<AppointmentResponse>>> CheckIn(Guid appointmentId, CancellationToken ct) =>
        Ok(ApiResponse<AppointmentResponse>.SuccessResponse(
            await appointmentsService.CheckInAsync(appointmentId, ct), "Appointment checked in."));

    [HttpPost("{appointmentId:guid}/cancel")]
    [Authorize(Roles = "Receptionist")]
    [ProducesResponseType<ApiResponse<AppointmentResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ApiResponse<AppointmentResponse>>> Cancel(Guid appointmentId, CancellationToken ct) =>
        Ok(ApiResponse<AppointmentResponse>.SuccessResponse(
            await appointmentsService.CancelAsync(appointmentId, ct), "Appointment cancelled."));

    [HttpPost("{appointmentId:guid}/no-show")]
    [Authorize(Roles = "Receptionist")]
    [ProducesResponseType<ApiResponse<AppointmentResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<AppointmentResponse>>> NoShow(Guid appointmentId, CancellationToken ct) =>
        Ok(ApiResponse<AppointmentResponse>.SuccessResponse(
            await appointmentsService.MarkNoShowAsync(appointmentId, ct), "Appointment marked as no-show."));

        [HttpPost("{appointmentId:guid}/reschedule")]
        [Authorize(Roles = "Receptionist")]
        [ProducesResponseType<ApiResponse<AppointmentResponse>>(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status409Conflict)]
        [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
        public async Task<ActionResult<ApiResponse<AppointmentResponse>>> Reschedule(
            Guid appointmentId, [FromBody] RescheduleAppointmentRequest request, CancellationToken ct) =>
            Ok(ApiResponse<AppointmentResponse>.SuccessResponse(
                await appointmentsService.RescheduleAsync(appointmentId, request, ct), "Appointment rescheduled."));
}