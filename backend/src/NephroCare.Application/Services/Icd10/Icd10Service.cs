using NephroCare.Application.DTOs.Icd10;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Services;

public class Icd10Service(IRepository<Icd10Code> codes, IIcd10Mapper icd10Mapper) : IIcd10Service
{
    public async Task<List<Icd10CodeResponse>> SearchAsync(Icd10SearchQuery query, CancellationToken ct = default)
    {
        var term = string.IsNullOrWhiteSpace(query.Q) ? null : query.Q.Trim().ToLowerInvariant();

        var items = await codes.GetAllAsync(
            c => term == null
                 || c.Code.ToLower().Contains(term)
                 || c.Description.ToLower().Contains(term),
            cancellationToken: ct);

        return items.OrderBy(c => c.Code).Select(icd10Mapper.ToResponse).ToList();
    }
}