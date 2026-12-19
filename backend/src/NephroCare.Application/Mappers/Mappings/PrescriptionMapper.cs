using NephroCare.Application.DTOs.Prescriptions;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Mappings;

public sealed class PrescriptionMapper : IPrescriptionMapper
{
    // Needs Patient.User and Doctor.User loaded.
    public PrescriptionResponse ToResponse(Prescription p) => new()
    {
        Id = p.Id,
        PatientId = p.Patient.User.Guid,
        DoctorId = p.Doctor.User.Guid,
        ExaminationId = p.ExaminationId,
        DrugName = p.DrugName,
        Dose = p.Dose,
        Frequency = p.Frequency,
        StartDate = p.StartDate,
        EndDate = p.EndDate
    };
}