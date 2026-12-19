using NephroCare.Application.DTOs.Hl7;
using NephroCare.Application.DTOs.Users;

namespace NephroCare.Application.Interfaces.IServices;

/// <summary>Admin view of the hl7_message table and manual resend (HL7-06).</summary>
public interface IHl7MessagesService
{
    Task<PagedResult<Hl7MessageResponse>> ListAsync(Hl7MessageListQuery query, CancellationToken ct = default);

    Task<Hl7MessageDetailResponse> GetAsync(long id, CancellationToken ct = default);

    /// <summary>
    /// Sends an outbound message in error again, once, and stores the new ACK.
    /// 404 for an unknown id; 409 when the message is inbound or not in error.
    /// </summary>
    Task<Hl7MessageDetailResponse> ResendAsync(long id, CancellationToken ct = default);
}
