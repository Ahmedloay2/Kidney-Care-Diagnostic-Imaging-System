using NephroCare.Application.DTOs.Icd10;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Mappings;

public sealed class Icd10Mapper : IIcd10Mapper
{
    public Icd10CodeResponse ToResponse(Icd10Code code) => new()
    {
        Code = code.Code,
        Description = code.Description
    };
}