using NephroCare.Application.DTOs.Examinations;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Mappings;

public sealed class ExaminationMapper : IExaminationMapper
{
    // Needs the Appointment loaded (for its uuid).
    public ExaminationResponse ToResponse(Examination e) => new()
    {
        Id = e.Id,
        AppointmentId = e.Appointment.Guid,
        Findings = e.Findings,
        Icd10Code = e.Icd10Code,
        ExaminedAt = e.ExaminedAt
    };
}