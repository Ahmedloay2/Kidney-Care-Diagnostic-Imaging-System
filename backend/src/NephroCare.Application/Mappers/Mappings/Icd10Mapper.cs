using NephroCare.Application.DTOs.Icd10;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Mappings;

public static class Icd10Mapper
{
    public static Icd10CodeResponse ToResponse(this Icd10Code code) => new()
    {
        Code = code.Code,
        Description = code.Description
    };
}