using NephroCare.Application.DTOs.Appointments;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Mappings;

public sealed class AppointmentMapper : IAppointmentMapper
{
    // Needs Patient.User, Doctor.User and ImagingStudy loaded.
    public AppointmentResponse ToResponse(Appointment a) => new()
    {
        Id = a.Guid,
        Patient = new AppointmentPatientResponse
        {
            UserId = a.Patient.User.Guid,
            FullName = a.Patient.FullName,
            NationalId = a.Patient.NationalId,
            Phone = a.Patient.User.Phone
        },
        Doctor = new AppointmentDoctorResponse
        {
            UserId = a.Doctor.User.Guid,
            FullName = a.Doctor.FullName
        },
        Type = a.Type,
        ScheduledAt = a.ScheduledAt,
        Status = a.Status,
        StudyUid = a.ImagingStudy?.StudyInstanceUid
    };
}