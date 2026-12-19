using NephroCare.Application.DTOs.Icd10;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Interfaces;

public interface IIcd10Mapper
{
    Icd10CodeResponse ToResponse(Icd10Code code);
}
