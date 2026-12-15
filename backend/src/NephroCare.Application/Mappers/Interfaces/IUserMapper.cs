using NephroCare.Application.DTOs.Users;
using NephroCare.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Text;

namespace NephroCare.Application.Mappers.Interfaces
{
    public interface IUserMapper
    {
        string? ResolveName(AppUser user);

        UserResponse ToUserResponse(AppUser user);

        UserStatusResponse ToStatusResponse(AppUser user);

        PasswordResetResponse ToPasswordResetResponse(AppUser user);

        /// <summary>Load the log with .Include(l => l.User).</summary>
        AuditLogResponse ToResponse(AuditLog log);
    }
}
