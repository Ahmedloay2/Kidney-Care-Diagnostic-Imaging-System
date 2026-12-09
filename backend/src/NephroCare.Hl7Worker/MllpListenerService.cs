using System.Net;
using System.Net.Sockets;
using Microsoft.Extensions.Options;
using NephroCare.Infrastructure.Services.Hl7;
using NephroCare.Infrastructure.Settings;

namespace NephroCare.Hl7Worker;

/// <summary>
/// HL7-01: MLLP listener on Hl7:ListenPort. Only Hl7:AllowedHost may connect; other connections are closed
/// without an answer. Each framed message is handled in its own DI scope and answered with an ACK on the same
/// connection, which may carry several messages.
/// </summary>
public class MllpListenerService(
    IServiceScopeFactory scopes,
    IOptions<Hl7Settings> options,
    ILogger<MllpListenerService> logger) : BackgroundService
{
    private readonly Hl7Settings _settings = options.Value;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var allowed = await ResolveAllowedAsync(_settings.AllowedHost, stoppingToken);

        var listener = new TcpListener(IPAddress.IPv6Any, _settings.ListenPort);
        listener.Server.DualMode = true;                           // IPv4 and IPv6 on one socket
        listener.Start();
        logger.LogInformation("HL7 MLLP listener on port {Port}, accepting only {Host}", _settings.ListenPort, _settings.AllowedHost);

        try
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                var client = await listener.AcceptTcpClientAsync(stoppingToken);
                _ = HandleClientAsync(client, allowed, stoppingToken);   // one task per connection
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
        }
        finally
        {
            listener.Stop();
        }
    }

    private async Task HandleClientAsync(TcpClient client, IReadOnlyList<IPAddress> allowed, CancellationToken ct)
    {
        using (client)
        {
            var remote = Normalize(((IPEndPoint)client.Client.RemoteEndPoint!).Address);
            if (!IsAllowed(remote, allowed))
            {
                logger.LogWarning("HL7 connection from {Remote} refused: only {Host} is allowed", remote, _settings.AllowedHost);
                return;
            }

            var stream = client.GetStream();
            try
            {
                while (!ct.IsCancellationRequested)
                {
                    var raw = await Mllp.ReadAsync(stream, ct);
                    if (raw is null) break;                        // the sender closed the connection

                    await using var scope = scopes.CreateAsyncScope();
                    var processor = scope.ServiceProvider.GetRequiredService<Hl7InboundProcessor>();
                    string ack;
                    try
                    {
                        ack = await processor.ProcessAsync(raw, ct);
                    }
                    catch (Exception ex) when (ex is not OperationCanceledException)
                    {
                        logger.LogError(ex, "HL7 message from {Remote} could not be processed", remote);
                        ack = processor.InternalErrorAck(raw);
                    }
                    await stream.WriteAsync(Mllp.Frame(ack), ct);
                }
            }
            catch (Exception ex) when (ex is IOException or InvalidDataException or SocketException)
            {
                logger.LogWarning("HL7 connection from {Remote} ended: {Reason}", remote, ex.Message);
            }
            catch (OperationCanceledException) when (ct.IsCancellationRequested)
            {
            }
        }
    }

    private static async Task<IReadOnlyList<IPAddress>> ResolveAllowedAsync(string host, CancellationToken ct)
    {
        if (IPAddress.TryParse(host, out var ip)) return [Normalize(ip)];
        var addresses = await Dns.GetHostAddressesAsync(host, ct);
        return addresses.Select(Normalize).ToList();
    }

    /// <summary>Loopback counts as one host whether the client used 127.0.0.1 or ::1.</summary>
    private static bool IsAllowed(IPAddress remote, IReadOnlyList<IPAddress> allowed) =>
        allowed.Any(a => a.Equals(remote) || (IPAddress.IsLoopback(a) && IPAddress.IsLoopback(remote)));

    private static IPAddress Normalize(IPAddress address) =>
        address.IsIPv4MappedToIPv6 ? address.MapToIPv4() : address;
}
