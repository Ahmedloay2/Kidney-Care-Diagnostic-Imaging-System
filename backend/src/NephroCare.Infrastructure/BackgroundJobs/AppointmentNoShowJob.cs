using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Infrastructure.BackgroundJobs;

/// <summary>Runs shortly after startup and every night just after midnight (clinic time).</summary>
public class AppointmentNoShowJob(
    IServiceScopeFactory scopeFactory,
    IClock clock,
    ILogger<AppointmentNoShowJob> logger) : BackgroundService
{
    private static readonly TimeSpan StartupDelay = TimeSpan.FromSeconds(10);   // let the app finish starting
    private static readonly TimeOnly RunAfterMidnight = new(0, 5);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await Task.Delay(StartupDelay, stoppingToken);

            while (!stoppingToken.IsCancellationRequested)
            {
                await RunOnceAsync(stoppingToken);

                var nextUtc = clock.ToUtc(clock.LocalToday.AddDays(1).ToDateTime(RunAfterMidnight));
                logger.LogInformation("AppointmentNoShowJob: next run at {NextRunUtc:u}", nextUtc);
                await Task.Delay(nextUtc - clock.UtcNow, stoppingToken);
            }
        }
        catch (OperationCanceledException) { /* application is stopping */ }
    }

    private async Task RunOnceAsync(CancellationToken ct)
    {
        try
        {
            List<int> ids;
            using (var findScope = scopeFactory.CreateScope())
            {
                ids = await findScope.ServiceProvider
                    .GetRequiredService<IAppointmentNoShowService>().FindOverdueIdsAsync(ct);
            }

            var marked = 0;
            foreach (var id in ids)
            {
                try
                {
                    // a fresh scope (and DbContext) per appointment, so one failure cannot affect the rest
                    using var itemScope = scopeFactory.CreateScope();
                    var service = itemScope.ServiceProvider.GetRequiredService<IAppointmentNoShowService>();
                    if (await service.MarkNoShowAsync(id, ct)) marked++;
                }
                catch (OperationCanceledException) { throw; }
                catch (Exception ex)
                {
                    logger.LogError(ex, "AppointmentNoShowJob: could not mark appointment {AppointmentId}", id);
                }
            }

            logger.LogInformation("AppointmentNoShowJob: marked {Marked} of {Found} overdue consultations as no-show",
                marked, ids.Count);
        }
        catch (OperationCanceledException) { throw; }
        catch (Exception ex)
        {
            logger.LogError(ex, "AppointmentNoShowJob: run failed");      // the next run will try again
        }
    }
}