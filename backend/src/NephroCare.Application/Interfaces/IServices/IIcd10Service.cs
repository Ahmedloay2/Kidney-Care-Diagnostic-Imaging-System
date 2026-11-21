using NephroCare.Application.DTOs.Icd10;

namespace NephroCare.Application.Interfaces.IServices;

public interface IIcd10Service
{
    Task<List<Icd10CodeResponse>> SearchAsync(Icd10SearchQuery query, CancellationToken ct = default);
}