using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Hemodialysis;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

[ApiController]
[Route("api/v1/stations")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
[ProducesResponseType(StatusCodes.Status404NotFound)]
[ProducesResponseType(StatusCodes.Status409Conflict)]
[ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
public class StationsController(IStationsService stationsService) : ControllerBase
{
    [HttpGet]
    [HttpGet("~/api/v1/dialysis-stations")]                 // the nurse pages call this path
    [Authorize(Roles = "Admin,Doctor,Nurse,Receptionist")]
    public async Task<ActionResult<ApiResponse<List<StationResponse>>>> GetStations(CancellationToken ct) =>
        Ok(ApiResponse<List<StationResponse>>.SuccessResponse(await stationsService.GetStationsAsync(ct)));

    [HttpPost]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType<ApiResponse<StationResponse>>(StatusCodes.Status201Created)]
    public async Task<ActionResult<ApiResponse<StationResponse>>> Create(
        [FromBody] CreateStationRequest request, CancellationToken ct)
    {
        var result = await stationsService.CreateAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<StationResponse>.SuccessResponse(result, "Station created.", StatusCodes.Status201Created));
    }

    [HttpPatch("{stationId:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ApiResponse<StationPatchResponse>>> Patch(
        int stationId, [FromBody] PatchStationRequest request, CancellationToken ct) =>
        Ok(ApiResponse<StationPatchResponse>.SuccessResponse(
            await stationsService.PatchAsync(stationId, request, ct), "Station updated."));
}