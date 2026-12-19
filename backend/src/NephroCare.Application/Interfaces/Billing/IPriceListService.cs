using NephroCare.Application.DTOs.Billing;

namespace NephroCare.Application.Interfaces.IServices;

/// <summary>Price list (BIL-01).</summary>
public interface IPriceListService
{
    Task<List<ServiceResponse>> ListAsync(CancellationToken ct = default);
    Task<ServiceResponse> CreateAsync(CreateServiceRequest request, CancellationToken ct = default);
    Task<ServiceResponse> PatchAsync(int serviceId, PatchServiceRequest request, CancellationToken ct = default);
}
