using System.Net.Sockets;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using NephroCare.Application.Interfaces.Hl7;
using NephroCare.Domain.Enums;
using NephroCare.Infrastructure.Settings;

namespace NephroCare.Infrastructure.Services.Hl7;

/// <summary>
/// Sends one message to the external endpoint (Hl7:ExternalHost / Hl7:ExternalPort) and waits for its ACK.
/// One connection per message; no retry. Unreachable endpoint, timeout or an unreadable reply come back as
/// a result without an ACK code, never as an exception.
/// </summary>
public class MllpClient(IOptions<Hl7Settings> options, ILogger<MllpClient> logger) : IHl7Sender
{
    private readonly Hl7Settings _settings = options.Value;

    public async Task<Hl7SendResult> SendAsync(string rawMessage, CancellationToken cancellationToken = default)
    {
        var endpoint = $"{_settings.ExternalHost}:{_settings.ExternalPort}";
        using var client = new TcpClient();

        try
        {
            using (var connect = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken))
            {
                connect.CancelAfter(TimeSpan.FromSeconds(_settings.ConnectTimeoutSeconds));
                await client.ConnectAsync(_settings.ExternalHost, _settings.ExternalPort, connect.Token);
            }
        }
        catch (Exception ex) when (ex is SocketException or OperationCanceledException && !cancellationToken.IsCancellationRequested)
        {
            logger.LogWarning("HL7 endpoint {Endpoint} unreachable: {Reason}", endpoint, ex.Message);
            return new Hl7SendResult(null, $"Endpoint unreachable ({endpoint}): {Reason(ex)}");
        }

        try
        {
            using var exchange = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            exchange.CancelAfter(TimeSpan.FromSeconds(_settings.AckTimeoutSeconds));

            var stream = client.GetStream();
            await stream.WriteAsync(Mllp.Frame(rawMessage), exchange.Token);
            var ack = await Mllp.ReadAsync(stream, exchange.Token);
            if (ack is null) return new Hl7SendResult(null, $"No ACK from {endpoint}: connection closed.");

            var (code, text) = Mllp.ReadAck(ack);
            return code switch
            {
                null => new Hl7SendResult(null, $"Unreadable ACK from {endpoint} (no MSA-1)."),
                Hl7AckCode.AA => new Hl7SendResult(code, null),
                _ => new Hl7SendResult(code, $"{code}: {text ?? "rejected by the receiver"}")
            };
        }
        catch (Exception ex) when (ex is IOException or SocketException or InvalidDataException
                                       or OperationCanceledException && !cancellationToken.IsCancellationRequested)
        {
            logger.LogWarning("HL7 exchange with {Endpoint} failed: {Reason}", endpoint, ex.Message);
            return new Hl7SendResult(null, $"No ACK from {endpoint}: {Reason(ex)}");
        }
    }

    private static string Reason(Exception ex) => ex is OperationCanceledException ? "timed out" : ex.Message;
}
