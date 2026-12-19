using NephroCare.Application.DTOs.Appointments;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Interfaces;

public interface IAppointmentMapper
{
    AppointmentResponse ToResponse(Appointment appointment);
}
