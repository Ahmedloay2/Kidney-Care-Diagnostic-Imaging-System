using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Infrastructure.BackgroundJobs;

/// <summary>Tops up the next days of sessions for every active plan: shortly after startup and every night after midnight (clinic time).</summary>
public class DialysisTopUpJob(
    IServiceScopeFactory scopeFactory,
    IClock clock,
    ILogger<DialysisTopUpJob> logger) : BackgroundService
{
    private static readonly TimeSpan StartupDelay = TimeSpan.FromSeconds(15);
    private static readonly TimeOnly RunAfterMidnight = new(0, 10);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await Task.Delay(StartupDelay, stoppingToken);

            while (!stoppingToken.IsCancellationRequested)
            {
                await RunOnceAsync(stoppingToken);

                var nextUtc = clock.ToUtc(clock.LocalToday.AddDays(1).ToDateTime(RunAfterMidnight));
                logger.LogInformation("DialysisTopUpJob: next run at {NextRunUtc:u}", nextUtc);
                await Task.Delay(nextUtc - clock.UtcNow, stoppingToken);
            }
        }
        catch (OperationCanceledException) { /* application is stopping */ }
    }

    private async Task RunOnceAsync(CancellationToken ct)
    {
        try
        {
            List<int> planIds;
            using (var scope = scopeFactory.CreateScope())
                planIds = await scope.ServiceProvider.GetRequiredService<IDialysisTopUpService>().GetActivePlanIdsAsync(ct);

            var created = 0;
            foreach (var id in planIds)
            {
                try
                {
                    using var planScope = scopeFactory.CreateScope();      // one failure must not stop the other plans
                    created += await planScope.ServiceProvider.GetRequiredService<IDialysisTopUpService>().TopUpAsync(id, ct);
                }
                catch (OperationCanceledException) { throw; }
                catch (Exception ex)
                {
                    logger.LogError(ex, "DialysisTopUpJob: could not top up plan {PlanId}", id);
                }
            }

            logger.LogInformation("DialysisTopUpJob: created {Created} sessions for {Plans} active plans", created, planIds.Count);
        }
        catch (OperationCanceledException) { throw; }
        catch (Exception ex)
        {
            logger.LogError(ex, "DialysisTopUpJob: run failed");            // the next run will try again
        }
    }
}