using Microsoft.EntityFrameworkCore;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services.Hemodialysis;

public class DialysisTopUpService(
    IRepository<DialysisPlan> plans,
    IDialysisScheduler scheduler,
    IUnitOfWork unitOfWork,
    IAuditService audit) : IDialysisTopUpService
{
    public async Task<List<int>> GetActivePlanIdsAsync(CancellationToken ct = default) =>
        (await plans.GetAllAsync(p => p.Status == PlanStatus.Active, cancellationToken: ct)).Select(p => p.Id).ToList();

    public async Task<int> TopUpAsync(int planId, CancellationToken ct = default)
    {
        var plan = await plans.GetByAsync(p => p.Id == planId && p.Status == PlanStatus.Active,
            q => q.Include(p => p.Patient).ThenInclude(pt => pt.User), ct);
        if (plan is null || plan.Patient.InfectionStatus == InfectionStatus.Unknown) return 0;

        var created = 0;
        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            var result = await scheduler.GenerateAsync(plan, ct);
            created = result.Created.Count;
            if (created > 0)
                await audit.LogAsync(null, "sessions_topup", "dialysis_plan", plan.Id,        // null user = system action
                    new { created, unplaced = result.Unplaced.Count }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return created;
    }
}