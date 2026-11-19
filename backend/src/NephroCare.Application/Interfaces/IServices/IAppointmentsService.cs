using NephroCare.Application.DTOs.Appointments;

namespace NephroCare.Application.Interfaces.IServices;

public interface IAppointmentsService
{
    Task<AppointmentResponse> BookAsync(CreateAppointmentRequest request, CancellationToken ct = default);
}