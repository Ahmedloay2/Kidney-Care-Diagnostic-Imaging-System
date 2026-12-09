using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Hl7;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Domain.Enums;

namespace NephroCare.Controllers;

/// <summary>HL7 monitor and manual resend for admins (HL7-06).</summary>
[ApiController]
[Route("api/v1/hl7/messages")]
[Authorize(Roles = "Admin")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class Hl7MessagesController(IHl7MessagesService hl7Messages) : ControllerBase
{
    /// <summary>Filters: type (ADT^A04, or ORU for every trigger), direction, status, date (clinic day). Newest first.</summary>
    [HttpGet]
    [ProducesResponseType<ApiResponse<PagedResult<Hl7MessageResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<PagedResult<Hl7MessageResponse>>>> List(
        [FromQuery] Hl7MessageListQuery query, CancellationToken ct) =>
        Ok(ApiResponse<PagedResult<Hl7MessageResponse>>.SuccessResponse(await hl7Messages.ListAsync(query, ct)));

    /// <summary>One message with its raw HL7 text.</summary>
    [HttpGet("{messageId:long}")]
    [ProducesResponseType<ApiResponse<Hl7MessageDetailResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<Hl7MessageDetailResponse>>> Get(long messageId, CancellationToken ct) =>
        Ok(ApiResponse<Hl7MessageDetailResponse>.SuccessResponse(await hl7Messages.GetAsync(messageId, ct)));

    /// <summary>Send an outbound message in error once more; the response carries the new ack_code and processing_status.</summary>
    [HttpPost("{messageId:long}/resend")]
    [ProducesResponseType<ApiResponse<Hl7MessageDetailResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ApiResponse<Hl7MessageDetailResponse>>> Resend(long messageId, CancellationToken ct)
    {
        var message = await hl7Messages.ResendAsync(messageId, ct);
        var text = message.ProcessingStatus == Hl7ProcessingStatus.Processed
            ? "Message resent and accepted."
            : "Message resent; the receiver did not accept it.";
        return Ok(ApiResponse<Hl7MessageDetailResponse>.SuccessResponse(message, text));
    }
}
