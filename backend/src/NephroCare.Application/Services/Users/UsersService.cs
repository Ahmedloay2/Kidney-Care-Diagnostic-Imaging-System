using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.Extensions.Options;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Application.Mappers.Mappings;
using NephroCare.Application.Services.Users;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;
using System.Linq.Expressions;

namespace NephroCare.Application.Services;

public class UsersService(
    IRepository<AppUser> users,
    IRepository<RefreshToken> refreshTokens,
    IRepository<AuditLog> auditLogs,
    IEnumerable<IDeactivationRule> deactivationRules,
    IUnitOfWork unitOfWork,
    IPasswordHasher passwordHasher,
    ICurrentUserService currentUser,
    IAuditService audit,
    IUserMapper userMapper,
    IOptions<AuthSettings> authOptions) : IUsersService
{
    private const string RoleError = "Role must be admin, doctor, nurse or receptionist.";
    private const string PhoneError = "A valid Egyptian mobile phone is required.";

    private static readonly Func<IQueryable<AppUser>, IIncludableQueryable<AppUser, object>> WithProfile =
        q => q.Include(u => u.Staff).Include(u => u.Patient);

    // ------------------------------------------------------------------ list / read

    public async Task<PagedResult<UserResponse>> GetUsersAsync(UserListQuery query, CancellationToken ct = default)
    {
        Role? role = null;
        if (!string.IsNullOrWhiteSpace(query.Role))
        {
            if (!TryParseStaffRole(query.Role, out var parsed)) throw new ValidationException("role", RoleError);
            role = parsed;
        }

        var active = query.Active;
        var term = string.IsNullOrWhiteSpace(query.Q) ? null : query.Q.Trim();
        string? phone = term is not null && PhoneNumber.TryNormalize(term, out var p) ? p : null;
        var lower = term?.ToLowerInvariant();

        // Staff only: admin has no access to patient accounts
        var (items, total) = await users.GetPageAsync(
            u => u.Role != Role.Patient
                 && (role == null || u.Role == role)
                 && (active == null || u.IsActive == active)
                 && (term == null
                     || (phone != null && u.Phone == phone)
                     || (u.Staff != null && u.Staff.FullName.ToLower().Contains(lower!))),
            q => q.OrderByDescending(u => u.Id),
            query.Page, query.PageSize, WithProfile, ct);

        return new PagedResult<UserResponse>(items.Select(userMapper.ToUserResponse).ToList(), total);
    }

    public async Task<UserResponse> GetUserAsync(Guid userId, CancellationToken ct = default) =>
        userMapper.ToUserResponse(await FindStaffUserAsync(userId, ct));

    // ------------------------------------------------------------------ create

    public async Task<UserResponse> CreateUserAsync(CreateUserRequest request, CancellationToken ct = default)
    {
        if (!PhoneNumber.TryNormalize(request.Phone, out var phone))
            throw new ValidationException("phone", PhoneError);
        if (!TryParseStaffRole(request.Role, out var role))
            throw new ValidationException("role", RoleError);
        if (await users.ExistByAsync(u => u.Phone == phone, ct))
            throw new ConflictException("A user with this phone already exists.");

        var actorId = await GetCurrentUserIdAsync(ct);

        var user = new AppUser
        {
            Phone = phone,
            HashedPassword = passwordHasher.Hash(authOptions.Value.DefaultPassword),
            MustChangePassword = true,
            Role = role,
            IsActive = true,
            Staff = new Staff
            {
                FullName = request.Name.Trim(),
                StaffType = Enum.Parse<StaffType>(role.ToString())     // staff_type always equals role
            }
        };

        // user + staff in one save; the audit row needs the generated id, so same transaction
        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            await users.AddAsync(user, ct);
            await unitOfWork.SaveChangesAsync(ct);
            await audit.LogAsync(actorId, "user_create", "app_user", user.Id,
                new { phone = user.Phone, role = role.ToApiName() }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return userMapper.ToUserResponse(user);
    }

    // ------------------------------------------------------------------ patch

    public async Task<UserResponse> PatchUserAsync(Guid userId, PatchUserRequest request, CancellationToken ct = default)
    {
        var user = await FindStaffUserAsync(userId, ct);
        var actorId = await GetCurrentUserIdAsync(ct);
        var phoneChanged = false;

        if (request.Phone is not null)
        {
            if (!PhoneNumber.TryNormalize(request.Phone, out var phone))
                throw new ValidationException("phone", PhoneError);

            if (phone != user.Phone)
            {
                if (await users.ExistByAsync(u => u.Id != user.Id && u.Phone == phone, ct))
                    throw new ConflictException("A user with this phone already exists.");

                user.Phone = phone;
                phoneChanged = true;
                await RevokeRefreshTokensAsync(user.Id, ct);          // phone change revokes all tokens
            }
        }

        if (request.Name is not null && user.Staff is not null)
            user.Staff.FullName = request.Name.Trim();

        await audit.LogAsync(actorId, "user_patch", "app_user", user.Id,
            new { name = request.Name?.Trim(), phoneChanged }, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return userMapper.ToUserResponse(user);
    }

    // ------------------------------------------------------------------ deactivate / reactivate / reset

    public async Task<UserStatusResponse> DeactivateAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await FindStaffUserAsync(userId, ct);
        var actorId = await GetCurrentUserIdAsync(ct);

        var context = new DeactivationContext(user, actorId);
        var reasons = new List<string>();
        foreach (var rule in deactivationRules)                        // sequential: one DbContext
        {
            var reason = await rule.CheckAsync(context, ct);
            if (reason is not null) reasons.Add(reason);
        }
        if (reasons.Count > 0)
            throw new ConflictException("User cannot be deactivated.", reasons);

        user.IsActive = false;
        await RevokeRefreshTokensAsync(user.Id, ct);
        await audit.LogAsync(actorId, "user_deactivate", "app_user", user.Id, null, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return userMapper.ToStatusResponse(user);
    }

    public async Task<UserStatusResponse> ReactivateAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await FindStaffUserAsync(userId, ct);
        var actorId = await GetCurrentUserIdAsync(ct);

        user.IsActive = true;
        await audit.LogAsync(actorId, "user_reactivate", "app_user", user.Id, null, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return userMapper.ToStatusResponse(user);
    }

    public async Task<PasswordResetResponse> ResetPasswordAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await FindStaffUserAsync(userId, ct);
        var actorId = await GetCurrentUserIdAsync(ct);

        user.HashedPassword = passwordHasher.Hash(authOptions.Value.DefaultPassword);
        user.MustChangePassword = true;
        await RevokeRefreshTokensAsync(user.Id, ct);                   // reset revokes all tokens
        await audit.LogAsync(actorId, "password_reset", "app_user", user.Id, null, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return userMapper.ToPasswordResetResponse(user);
    }

    // ------------------------------------------------------------------ audit log

    public async Task<PagedResult<AuditLogResponse>> GetAuditLogsAsync(AuditLogFilter filter, CancellationToken ct = default)
    {
        int? userInt = null;
        if (filter.UserId is Guid userGuid)
        {
            var u = await users.GetByAsync(x => x.Guid == userGuid, ct);
            if (u is null) return new PagedResult<AuditLogResponse>([], 0);
            userInt = u.Id;
        }

        var action = filter.Action; var entity = filter.Entity; var entityId = filter.EntityId;
        DateTime? from = filter.From is null ? null : AsUtc(filter.From.Value);
        DateTime? to = filter.To is null ? null : AsUtc(filter.To.Value);

        var (items, total) = await auditLogs.GetPageAsync(
            l => (userInt == null || l.UserId == userInt)
              && (action == null || l.Action == action)
              && (entity == null || l.Entity == entity)
              && (entityId == null || l.EntityId == entityId)
              && (from == null || l.CreatedAt >= from)
              && (to == null || l.CreatedAt <= to),
            q => q.OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id),
            filter.Page, filter.PageSize,
            q => q.Include(l => l.User), ct);

        return new PagedResult<AuditLogResponse>(items.Select(userMapper.ToResponse).ToList(), total);
    }

    // ------------------------------------------------------------------ helpers

    private async Task<AppUser> FindStaffUserAsync(Guid guid, CancellationToken ct) =>
        await users.GetByAsync(u => u.Guid == guid && u.Role != Role.Patient, WithProfile, ct)
        ?? throw new NotFoundException("User not found.");

    private async Task<int> GetCurrentUserIdAsync(CancellationToken ct)
    {
        var guid = currentUser.UserGuid;
        var user = await users.GetByAsync(u => u.Guid == guid, ct)
            ?? throw new UnauthorizedException("Account not found or deactivated.");
        return user.Id;
    }

    private async Task RevokeRefreshTokensAsync(int userId, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var tokens = await refreshTokens.GetAllAsync(t => t.UserId == userId && t.RevokedAt == null, cancellationToken: ct);
        foreach (var token in tokens) token.RevokedAt = now;           // saved by the caller's SaveChanges
    }

    private static bool TryParseStaffRole(string? value, out Role role)
    {
        role = default;
        // match by name so numeric strings like "1" are rejected
        var name = Enum.GetNames<Role>().FirstOrDefault(n =>
            string.Equals(n, value?.Trim(), StringComparison.OrdinalIgnoreCase));
        return name is not null && Enum.TryParse(name, out role) && role != Role.Patient;
    }

    private static DateTime AsUtc(DateTime d) =>
        d.Kind == DateTimeKind.Unspecified ? DateTime.SpecifyKind(d, DateTimeKind.Utc) : d.ToUniversalTime();
}
