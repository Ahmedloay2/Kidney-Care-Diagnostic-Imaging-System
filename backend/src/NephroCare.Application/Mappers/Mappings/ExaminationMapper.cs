using NephroCare.Application.DTOs.Examinations;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Mappings;

public static class ExaminationMapper
{
    // Needs the Appointment loaded (for its uuid).
    public static ExaminationResponse ToResponse(this Examination e) => new()
    {
        Id = e.Id,
        AppointmentId = e.Appointment.Guid,
        Findings = e.Findings,
        Icd10Code = e.Icd10Code,
        ExaminedAt = e.ExaminedAt
    };
}