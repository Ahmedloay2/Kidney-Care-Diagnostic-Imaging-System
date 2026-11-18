using NephroCare.Application.DTOs.Users;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Mappings;

public static class UserMapper
{
    public static string? ResolveName(this AppUser user) => user.Staff?.FullName ?? user.Patient?.FullName;

    public static UserResponse ToUserResponse(this AppUser user) => new()
    {
        Id = user.Guid,
        Phone = user.Phone,
        Role = user.Role.ToApiName(),
        Name = user.ResolveName(),
        IsActive = user.IsActive,
        MustChangePassword = user.MustChangePassword
    };

    public static UserStatusResponse ToStatusResponse(this AppUser user) => new() { Id = user.Guid, IsActive = user.IsActive };

    public static PasswordResetResponse ToPasswordResetResponse(this AppUser user) =>
        new() { Id = user.Guid, PasswordReset = true, MustChangePassword = user.MustChangePassword };

    // Load the log with .Include(l => l.User)
    public static AuditLogResponse ToResponse(this AuditLog log) => new()
    {
        Id = log.Id,
        UserId = log.User?.Guid,
        Action = log.Action,
        Entity = log.Entity,
        EntityId = log.EntityId,
        Details = log.Details,
        CreatedAt = log.CreatedAt
    };
}
