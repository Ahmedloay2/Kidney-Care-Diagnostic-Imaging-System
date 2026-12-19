namespace NephroCare.Application.Interfaces;

public interface IAuditService
{
    /// <summary>Adds the row only. It is saved with the caller's SaveChanges, so it is atomic with the change.</summary>
    Task LogAsync(int? userId, string action, string entity, int? entityId, object? details = null, CancellationToken cancellationToken = default);

    /// <summary>Adds and saves at once. Use only for failed logins, where nothing else is pending.</summary>
    Task LogImmediateAsync(int? userId, string action, string entity, int? entityId, object? details = null, CancellationToken cancellationToken = default);
}