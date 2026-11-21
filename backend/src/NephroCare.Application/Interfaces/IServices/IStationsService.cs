using NephroCare.Application.DTOs.Hemodialysis;

namespace NephroCare.Application.Interfaces.IServices;

public interface IStationsService
{
    Task<List<StationResponse>> GetStationsAsync(CancellationToken ct = default);
    Task<StationResponse> CreateAsync(CreateStationRequest request, CancellationToken ct = default);
    Task<StationPatchResponse> PatchAsync(int stationId, PatchStationRequest request, CancellationToken ct = default);
}