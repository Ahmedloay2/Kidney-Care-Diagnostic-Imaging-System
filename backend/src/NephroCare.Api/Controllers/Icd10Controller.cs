using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Icd10;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

[ApiController]
[Route("api/v1/icd10")]
[Authorize(Roles = "Receptionist,Doctor")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class Icd10Controller(IIcd10Service icd10Service) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<ApiResponse<List<Icd10CodeResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<List<Icd10CodeResponse>>>> Search(
        [FromQuery] Icd10SearchQuery query, CancellationToken ct) =>
        Ok(ApiResponse<List<Icd10CodeResponse>>.SuccessResponse(await icd10Service.SearchAsync(query, ct)));
}