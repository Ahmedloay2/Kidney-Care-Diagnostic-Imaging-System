using NephroCare.Application.DTOs.Appointments;
using NephroCare.Application.DTOs.Users;

namespace NephroCare.Application.Interfaces.IServices;

public interface IAppointmentsService
{
    Task<AppointmentResponse> BookAsync(CreateAppointmentRequest request, CancellationToken ct = default);
    Task<PagedResult<AppointmentResponse>> GetAppointmentsAsync(AppointmentListQuery query, CancellationToken ct = default);
    Task<AppointmentResponse> GetAppointmentAsync(Guid appointmentId, CancellationToken ct = default);
    Task<AppointmentResponse> CheckInAsync(Guid appointmentId, CancellationToken ct = default);
    Task<AppointmentResponse> CancelAsync(Guid appointmentId, CancellationToken ct = default);
    Task<AppointmentResponse> MarkNoShowAsync(Guid appointmentId, CancellationToken ct = default);
    Task<AppointmentResponse> RescheduleAsync(Guid appointmentId, RescheduleAppointmentRequest request, CancellationToken ct = default);
}