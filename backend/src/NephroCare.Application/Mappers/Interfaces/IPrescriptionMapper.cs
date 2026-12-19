using NephroCare.Application.DTOs.Prescriptions;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Interfaces;

public interface IPrescriptionMapper
{
    PrescriptionResponse ToResponse(Prescription prescription);
}
