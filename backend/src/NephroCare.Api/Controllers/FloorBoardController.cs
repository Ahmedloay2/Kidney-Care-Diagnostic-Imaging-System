using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Hemodialysis;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

[ApiController]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
[ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
public class FloorBoardController(IFloorBoardService floorBoardService) : ControllerBase
{
    [HttpGet("api/v1/dialysis/floor-board")]
    [HttpGet("api/v1/dialysis-floor-board")]                 // the nurse pages call this path
    [Authorize(Roles = "Admin,Doctor,Nurse,Receptionist")]
    public async Task<ActionResult<ApiResponse<FloorBoardResponse>>> Get([FromQuery] DateQuery query, CancellationToken ct) =>
        Ok(ApiResponse<FloorBoardResponse>.SuccessResponse(await floorBoardService.GetAsync(query, ct)));
}