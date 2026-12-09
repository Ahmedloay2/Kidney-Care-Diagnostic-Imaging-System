using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Infrastructure.BackgroundJobs;

public class CdssStartupRecovery : IHostedService
{
    private readonly IServiceScopeFactory _scopes;
    private readonly ILogger<CdssStartupRecovery> _log;

    public CdssStartupRecovery(IServiceScopeFactory scopes, ILogger<CdssStartupRecovery> log)
    {
        _scopes = scopes;
        _log = log;
    }

    public async Task StartAsync(CancellationToken ct)
    {
        try
        {
            using var scope = _scopes.CreateScope();
            var results = scope.ServiceProvider.GetRequiredService<IRepository<CdssResult>>();
            var uow = scope.ServiceProvider.GetRequiredService<IUnitOfWork>();

            var stuck = await results.GetAllAsync(x => x.Status == CdssStatus.Running, cancellationToken: ct);
            foreach (var row in stuck)
            {
                row.Status = CdssStatus.Failed;
                row.Error = "The API restarted during the job";
                row.FinishedAt = row.UpdatedAt = DateTime.UtcNow;
            }
            await uow.SaveChangesAsync(ct);
        }
        catch (Exception e) { _log.LogError(e, "CDSS recovery failed"); }
    }

    public Task StopAsync(CancellationToken ct) => Task.CompletedTask;
}