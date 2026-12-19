using System.Text.Json;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;

namespace NephroCare.Infrastructure.Services;

public class AuditService(IRepository<AuditLog> logs, IUnitOfWork unitOfWork) : IAuditService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public Task LogAsync(int? userId, string action, string entity, int? entityId,
        object? details = null, CancellationToken cancellationToken = default) =>
        logs.AddAsync(new AuditLog
        {
            UserId = userId,
            Action = action,
            Entity = entity,
            EntityId = entityId,
            Details = details is null ? null : JsonSerializer.Serialize(details, JsonOptions)
        }, cancellationToken);

    public async Task LogImmediateAsync(int? userId, string action, string entity, int? entityId,
        object? details = null, CancellationToken cancellationToken = default)
    {
        await LogAsync(userId, action, entity, entityId, details, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);
    }
}