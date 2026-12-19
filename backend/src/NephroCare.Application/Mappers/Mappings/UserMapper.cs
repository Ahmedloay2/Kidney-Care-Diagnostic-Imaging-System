using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Mappings;

public sealed class UserMapper : IUserMapper
{
    public string? ResolveName(AppUser user) => user.Staff?.FullName ?? user.Patient?.FullName;

    public UserResponse ToUserResponse(AppUser user) => new()
    {
        Id = user.Guid,
        Phone = user.Phone,
        Role = user.Role.ToApiName(),
        Name = ResolveName(user),
        IsActive = user.IsActive,
        MustChangePassword = user.MustChangePassword
    };

    public UserStatusResponse ToStatusResponse(AppUser user) => new() { Id = user.Guid, IsActive = user.IsActive };

    public PasswordResetResponse ToPasswordResetResponse(AppUser user) =>
        new() { Id = user.Guid, PasswordReset = true, MustChangePassword = user.MustChangePassword };

    // Load the log with .Include(l => l.User)
    public AuditLogResponse ToResponse(AuditLog log) => new()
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