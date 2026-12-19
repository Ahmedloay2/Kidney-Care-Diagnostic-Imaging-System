using NephroCare.Application.DTOs.Users;

namespace NephroCare.Application.Interfaces.IServices;

public interface IUsersService
{
    Task<PagedResult<UserResponse>> GetUsersAsync(UserListQuery query, CancellationToken ct = default);
    Task<UserResponse> CreateUserAsync(CreateUserRequest request, CancellationToken ct = default);
    Task<UserResponse> GetUserAsync(Guid userId, CancellationToken ct = default);
    Task<UserResponse> PatchUserAsync(Guid userId, PatchUserRequest request, CancellationToken ct = default);
    Task<UserStatusResponse> DeactivateAsync(Guid userId, CancellationToken ct = default);
    Task<UserStatusResponse> ReactivateAsync(Guid userId, CancellationToken ct = default);
    Task<PasswordResetResponse> ResetPasswordAsync(Guid userId, CancellationToken ct = default);
    Task<PagedResult<AuditLogResponse>> GetAuditLogsAsync(AuditLogFilter filter, CancellationToken ct = default);
}
