using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Billing;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Filters;

namespace NephroCare.Controllers;

/// <summary>Unbilled items, invoices and mock payment (BIL-02 to BIL-07).</summary>
[ApiController]
[Route("api/v1/invoices")]
[Authorize]                                                   // roles are set per action
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class InvoicesController(IInvoicesService invoicesService) : ControllerBase
{
    /// <summary>Completed visits and sessions not on an unpaid or paid invoice.</summary>
    [HttpGet("/api/v1/patients/{userId:guid}/unbilled-items")]
    [Authorize(Roles = "Receptionist")]
    [ProducesResponseType<ApiResponse<List<UnbilledItemResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<List<UnbilledItemResponse>>>> Unbilled(Guid userId, CancellationToken ct) =>
        Ok(ApiResponse<List<UnbilledItemResponse>>.SuccessResponse(await invoicesService.GetUnbilledItemsAsync(userId, ct)));

    /// <summary>
    /// Generate an invoice. Requires an Idempotency-Key header (UUID): repeating the same key and request
    /// returns the original invoice with 200; the same key with a different request returns 409.
    /// </summary>
    [HttpPost]
    [Authorize(Roles = "Receptionist")]
    [RequiresIdempotencyKey]
    [ProducesResponseType<ApiResponse<InvoiceResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiResponse<InvoiceResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<InvoiceResponse>>> Create(
        [FromBody] CreateInvoiceRequest request, CancellationToken ct)
    {
        string? idempotencyKey = Request.Headers[RequiresIdempotencyKeyAttribute.HeaderName];
        var (invoice, created) = await invoicesService.CreateAsync(idempotencyKey, request, ct);
        return created
            ? StatusCode(StatusCodes.Status201Created,
                ApiResponse<InvoiceResponse>.SuccessResponse(invoice, "Invoice created.", StatusCodes.Status201Created))
            : Ok(ApiResponse<InvoiceResponse>.SuccessResponse(invoice, "Invoice already created for this Idempotency-Key."));
    }

    /// <summary>Filters: patient, status, date (issue date in the clinic time zone).</summary>
    [HttpGet]
    [Authorize(Roles = "Receptionist,Admin")]
    [ProducesResponseType<ApiResponse<PagedResult<InvoiceResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<PagedResult<InvoiceResponse>>>> List(
        [FromQuery] InvoiceListQuery query, CancellationToken ct) =>
        Ok(ApiResponse<PagedResult<InvoiceResponse>>.SuccessResponse(await invoicesService.ListAsync(query, ct)));

    /// <summary>Invoice with its lines. A patient may open only their own.</summary>
    [HttpGet("{invoiceNumber}")]
    [Authorize(Roles = "Receptionist,Admin,Patient")]
    [ProducesResponseType<ApiResponse<InvoiceResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<InvoiceResponse>>> Get(string invoiceNumber, CancellationToken ct) =>
        Ok(ApiResponse<InvoiceResponse>.SuccessResponse(await invoicesService.GetAsync(invoiceNumber, ct)));

    /// <summary>Mock payment of an unpaid invoice. A second payment returns 409.</summary>
    [HttpPost("{invoiceNumber}/pay")]
    [Authorize(Roles = "Receptionist")]
    [ProducesResponseType<ApiResponse<InvoiceResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<InvoiceResponse>>> Pay(
        string invoiceNumber, [FromBody] PayInvoiceRequest request, CancellationToken ct) =>
        Ok(ApiResponse<InvoiceResponse>.SuccessResponse(await invoicesService.PayAsync(invoiceNumber, request, ct), "Invoice paid."));

    /// <summary>Cancel an unpaid invoice; its items return to the unbilled list.</summary>
    [HttpPost("{invoiceNumber}/cancel")]
    [Authorize(Roles = "Receptionist")]
    [ProducesResponseType<ApiResponse<InvoiceResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ApiResponse<InvoiceResponse>>> Cancel(string invoiceNumber, CancellationToken ct) =>
        Ok(ApiResponse<InvoiceResponse>.SuccessResponse(await invoicesService.CancelAsync(invoiceNumber, ct), "Invoice cancelled."));

    [HttpGet("{invoiceNumber}/pdf")]
    [Authorize(Roles = "Receptionist,Patient")]
    [Produces("application/pdf")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Pdf(string invoiceNumber, CancellationToken ct)
    {
        var (content, fileName) = await invoicesService.GetPdfAsync(invoiceNumber, ct);
        return File(content, "application/pdf", fileName);
    }
}
