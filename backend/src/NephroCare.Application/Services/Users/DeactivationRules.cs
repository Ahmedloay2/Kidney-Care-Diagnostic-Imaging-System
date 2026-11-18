// Application/Services/Users/DeactivationRules.cs
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services.Users;

public sealed record DeactivationContext(AppUser Target, int CurrentUserId);

public interface IDeactivationRule
{
    /// <summary>Returns a reason when deactivation must be blocked, otherwise null.</summary>
    Task<string?> CheckAsync(DeactivationContext context, CancellationToken ct);
}

public sealed class OwnAccountRule : IDeactivationRule
{
    public Task<string?> CheckAsync(DeactivationContext c, CancellationToken ct) =>
        Task.FromResult<string?>(c.Target.Id == c.CurrentUserId ? "You cannot deactivate your own account." : null);
}

public sealed class LastActiveAdminRule(IRepository<AppUser> users) : IDeactivationRule
{
    public async Task<string?> CheckAsync(DeactivationContext c, CancellationToken ct)
    {
        var t = c.Target;
        if (t.Role != Role.Admin || !t.IsActive) return null;
        var otherActiveAdmin = await users.ExistByAsync(
            u => u.Role == Role.Admin && u.IsActive && u.Id != t.Id, ct);
        return otherActiveAdmin ? null : "The last active administrator cannot be deactivated.";
    }
}

public sealed class DoctorFutureAppointmentsRule(IRepository<Appointment> appointments) : IDeactivationRule
{
    public async Task<string?> CheckAsync(DeactivationContext c, CancellationToken ct)
    {
        if (c.Target.Role != Role.Doctor || c.Target.Staff is null) return null;
        var staffId = c.Target.Staff.Id;
        var now = DateTime.UtcNow;

        var future = await appointments.GetAllAsync(
            a => a.DoctorId == staffId && a.ScheduledAt > now &&
                 (a.Status == AppointmentStatus.Booked || a.Status == AppointmentStatus.CheckedIn),
            cancellationToken: ct);

        return future.Count == 0 ? null
            : $"Doctor has future appointments: {string.Join(", ", future.Take(10).Select(a => a.Guid))}"
              + (future.Count > 10 ? $" (+{future.Count - 10} more)" : "");
    }
}

public sealed class DoctorActivePlanRule(IRepository<DialysisPlan> plans) : IDeactivationRule
{
    public async Task<string?> CheckAsync(DeactivationContext c, CancellationToken ct)
    {
        if (c.Target.Role != Role.Doctor || c.Target.Staff is null) return null;
        var staffId = c.Target.Staff.Id;

        // adjust names to your entity (DoctorId / Status / PlanStatus.Active)
        var active = await plans.GetAllAsync(p => p.DoctorId == staffId && p.Status == PlanStatus.Active,
            cancellationToken: ct);

        return active.Count == 0 ? null
            : $"Doctor has {active.Count} active dialysis plan(s): {string.Join(", ", active.Take(10).Select(p => p.Guid))}";
    }
}

public sealed class NurseInProgressSessionRule(IRepository<DialysisSession> sessions) : IDeactivationRule
{
    public async Task<string?> CheckAsync(DeactivationContext c, CancellationToken ct)
    {
        if (c.Target.Role != Role.Nurse || c.Target.Staff is null) return null;
        var staffId = c.Target.Staff.Id;

        var active = await sessions.GetAllAsync(
            s => s.NurseId == staffId && s.Status == SessionStatus.InProgress, cancellationToken: ct);

        return active.Count == 0 ? null
            : $"Nurse has in-progress sessions: {string.Join(", ", active.Take(10).Select(s => s.Guid))}";
    }
}