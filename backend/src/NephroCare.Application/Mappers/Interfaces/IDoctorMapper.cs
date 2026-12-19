using NephroCare.Application.DTOs.Doctors;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Interfaces;

public interface IDoctorMapper
{
    DoctorResponse ToResponse(Staff staff);
}
