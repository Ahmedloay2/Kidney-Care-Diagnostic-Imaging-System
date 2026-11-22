using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Billing;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

/// <summary>Price list (BIL-01).</summary>
[ApiController]
[Route("api/v1/services")]
[Authorize]                                                   // roles are set per action
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class ServicesController(IPriceListService priceList) : ControllerBase
{
    [HttpGet]
    [Authorize(Roles = "Admin,Receptionist,Doctor")]
    [ProducesResponseType<ApiResponse<List<ServiceResponse>>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<List<ServiceResponse>>>> List(CancellationToken ct) =>
        Ok(ApiResponse<List<ServiceResponse>>.SuccessResponse(await priceList.ListAsync(ct)));

    [HttpPost]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType<ApiResponse<ServiceResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<ServiceResponse>>> Create(
        [FromBody] CreateServiceRequest request, CancellationToken ct)
    {
        var result = await priceList.CreateAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<ServiceResponse>.SuccessResponse(result, "Service created.", StatusCodes.Status201Created));
    }

    /// <summary>Edit name or price. Existing invoices keep their price.</summary>
    [HttpPatch("{serviceId:int}")]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType<ApiResponse<ServiceResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<ServiceResponse>>> Patch(
        int serviceId, [FromBody] PatchServiceRequest request, CancellationToken ct) =>
        Ok(ApiResponse<ServiceResponse>.SuccessResponse(await priceList.PatchAsync(serviceId, request, ct), "Service updated."));
}
