using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Imaging;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

[ApiController]
[Route("api/v1/studies")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class StudiesController(IStudyImportService importService) : ControllerBase
{
    [HttpPost("sync")]
    [Authorize(Roles = "Doctor,Receptionist")]
    [ProducesResponseType<ApiResponse<SyncStudiesResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status502BadGateway)]
    public async Task<ActionResult<ApiResponse<SyncStudiesResponse>>> Sync(CancellationToken ct) =>
        Ok(ApiResponse<SyncStudiesResponse>.SuccessResponse(await importService.SyncAsync(ct), "Sync finished."));
}