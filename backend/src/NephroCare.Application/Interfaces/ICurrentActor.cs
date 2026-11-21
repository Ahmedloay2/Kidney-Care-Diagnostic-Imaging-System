using NephroCare.Domain.Entities;

namespace NephroCare.Application.Interfaces;

public interface ICurrentActor
{
    /// <summary>app_user.id of the caller (what audit_log.user_id needs).</summary>
    Task<int> GetUserIdAsync(CancellationToken ct = default);

    /// <summary>The caller's staff row, with User loaded.</summary>
    Task<Staff> GetStaffAsync(CancellationToken ct = default);
}