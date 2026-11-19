using NephroCare.Application.DTOs.Appointments;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Mappings;

public static class AppointmentMapper
{
    // Needs Patient.User and Doctor.User loaded.
    public static AppointmentResponse ToResponse(this Appointment a) => new()
    {
        Id = a.Guid,
        Patient = new PersonRefResponse { Id = a.Patient.User.Guid, FullName = a.Patient.FullName },
        Doctor = new PersonRefResponse { Id = a.Doctor.User.Guid, FullName = a.Doctor.FullName },
        Type = a.Type,
        ScheduledAt = a.ScheduledAt,
        Status = a.Status
    };
}