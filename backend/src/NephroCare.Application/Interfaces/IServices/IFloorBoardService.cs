using NephroCare.Application.DTOs.Hemodialysis;

namespace NephroCare.Application.Interfaces.IServices;

public interface IFloorBoardService
{
    Task<FloorBoardResponse> GetAsync(DateQuery query, CancellationToken ct = default);
}