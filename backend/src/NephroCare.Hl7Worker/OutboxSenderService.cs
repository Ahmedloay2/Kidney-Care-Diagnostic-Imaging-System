using Microsoft.Extensions.Options;
using NephroCare.Infrastructure.Services.Hl7;
using NephroCare.Infrastructure.Settings;

namespace NephroCare.Hl7Worker;

/// <summary>
/// Sender loop: every Hl7:SendIntervalSeconds, sends the pending outbound messages (ORU, SIU) to the external
/// endpoint. A full batch is followed immediately by the next one.
/// </summary>
public class OutboxSenderService(
    IServiceScopeFactory scopes,
    IOptions<Hl7Settings> options,
    ILogger<OutboxSenderService> logger) : BackgroundService
{
    private const int BatchSize = 50;
    private readonly Hl7Settings _settings = options.Value;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var interval = TimeSpan.FromSeconds(Math.Max(1, _settings.SendIntervalSeconds));
        logger.LogInformation("HL7 outbox sender: every {Seconds}s to {Host}:{Port}",
            interval.TotalSeconds, _settings.ExternalHost, _settings.ExternalPort);

        while (!stoppingToken.IsCancellationRequested)
        {
            var sent = 0;
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var dispatcher = scope.ServiceProvider.GetRequiredService<Hl7OutboxDispatcher>();
                sent = await dispatcher.DispatchPendingAsync(BatchSize, stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                return;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "HL7 outbox run failed; trying again in {Seconds}s", interval.TotalSeconds);
            }

            if (sent < BatchSize)
            {
                try { await Task.Delay(interval, stoppingToken); }
                catch (OperationCanceledException) { return; }
            }
        }
    }
}
