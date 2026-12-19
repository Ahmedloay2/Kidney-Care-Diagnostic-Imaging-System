using NephroCare.Domain.Enums;

namespace NephroCare.Application.Interfaces.Hl7;

/// <summary>
/// Result of one delivery attempt. AckCode is null when no ACK came back (endpoint unreachable, timeout,
/// unreadable reply); Error then explains why. AA has no error.
/// </summary>
public record Hl7SendResult(Hl7AckCode? AckCode, string? Error)
{
    public bool Accepted => AckCode == Hl7AckCode.AA;
}

/// <summary>Sends one HL7 message to the configured external endpoint over MLLP and reads its ACK. Never retries.</summary>
public interface IHl7Sender
{
    Task<Hl7SendResult> SendAsync(string rawMessage, CancellationToken cancellationToken = default);
}
