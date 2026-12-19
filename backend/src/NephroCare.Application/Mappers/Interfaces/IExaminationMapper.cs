using NephroCare.Application.DTOs.Examinations;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Interfaces;

public interface IExaminationMapper
{
    ExaminationResponse ToResponse(Examination examination);
}
