using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using Microsoft.Extensions.Options;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Auth.Requrests;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;
using NephroCare.Application.DTOs.Auth;

namespace NephroCare.Application.Services.Auth;

public class AuthService(
    IRepository<AppUser> users,
    IRepository<RefreshToken> refreshTokens,
    IUnitOfWork unitOfWork,
    ITokenService tokenService,
    IPasswordHasher passwordHasher,
    IPasswordPolicy passwordPolicy,
    ICurrentUserService currentUser,
    IAuditService audit,
    IAuthMapper authMapper) : IAuthService
{
    private const string InvalidCredentials = "Invalid phone or password.";
    private const string InvalidRefreshToken = "Invalid or expired refresh token.";

    private static readonly Func<IQueryable<AppUser>, IIncludableQueryable<AppUser, object>> WithProfile =
        q => q.Include(u => u.Staff).Include(u => u.Patient);

    public async Task<AuthTokensResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        string? phone = null;
        AppUser? user = null;

        if (PhoneNumber.TryNormalize(request.Phone, out var canonical))
        {
            phone = canonical;
            user = await users.GetByAsync(u => u.Phone == canonical, include: WithProfile, cancellationToken: ct);  // profile loaded: full_name
        }

        bool passwordOk;
        if (user is not null) passwordOk = passwordHasher.Verify(request.Password, user.HashedPassword);
        else { passwordHasher.Hash(request.Password); passwordOk = false; }   // equalize timing

        if (!passwordOk)
        {
            await audit.LogImmediateAsync(user?.Id, "login_failed", "app_user", user?.Id,
                new { phone, reason = "invalid_credentials" }, ct);
            throw new UnauthorizedException(InvalidCredentials);
        }

        if (!user!.IsActive)
        {
            await audit.LogImmediateAsync(user.Id, "login_failed", "app_user", user.Id,
                new { phone, reason = "inactive" }, ct);
            throw new UnauthorizedException("This account is deactivated.");
        }

        var access = tokenService.GenerateAccessToken(user);
        var (rawRefresh, refreshEntity) = tokenService.GenerateRefreshToken(user);

        await refreshTokens.AddAsync(refreshEntity, ct);
        await audit.LogAsync(user.Id, "login", "app_user", user.Id, null, ct);
        await unitOfWork.SaveChangesAsync(ct);                       // token + audit in one save

        return authMapper.ToAuthTokensResponse(user, access, rawRefresh, refreshEntity.ExpiresAt);
    }

    public async Task<AuthTokensResponse> RefreshAsync(RefreshTokenRequest request, CancellationToken ct = default)
    {
        var hash = tokenService.Hash(request.RefreshToken);
        var stored = await refreshTokens.GetByAsync(t => t.TokenHash == hash, ct);

        var now = DateTime.UtcNow;
        if (stored is null || stored.RevokedAt is not null || stored.ExpiresAt <= now)
            throw new UnauthorizedException(InvalidRefreshToken);

        var user = await users.GetByAsync(u => u.Id == stored.UserId, include: WithProfile, cancellationToken: ct);
        if (user is null || !user.IsActive)
            throw new UnauthorizedException(InvalidRefreshToken);

        stored.RevokedAt = now;                                       // tracked: no Update() call
        var access = tokenService.GenerateAccessToken(user);
        var (rawRefresh, refreshEntity) = tokenService.GenerateRefreshToken(user);
        await refreshTokens.AddAsync(refreshEntity, ct);

        try { await unitOfWork.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException)                          // lost the race: another request rotated it first
        { throw new UnauthorizedException(InvalidRefreshToken); }

        return authMapper.ToAuthTokensResponse(user, access, rawRefresh, refreshEntity.ExpiresAt);
    }

    public async Task LogoutAsync(LogoutRequest request, CancellationToken ct = default)
    {
        var user = await GetActiveCurrentUserAsync(withProfile: false, ct);

        var hash = tokenService.Hash(request.RefreshToken);
        var stored = await refreshTokens.GetByAsync(
            t => t.TokenHash == hash && t.UserId == user.Id && t.RevokedAt == null, ct);
        if (stored is not null) stored.RevokedAt = DateTime.UtcNow;

        await audit.LogAsync(user.Id, "logout", "app_user", user.Id, null, ct);
        await unitOfWork.SaveChangesAsync(ct);
    }

    public async Task ChangePasswordAsync(ChangePasswordRequest request, CancellationToken ct = default)
    {
        var user = await GetActiveCurrentUserAsync(withProfile: false, ct);

        if (!passwordHasher.Verify(request.CurrentPassword, user.HashedPassword))
            throw new UnauthorizedException("Current password is incorrect.");          // 401 per spec

        passwordPolicy.EnsureValid(request.NewPassword, user.Phone);                   // 422

        user.HashedPassword = passwordHasher.Hash(request.NewPassword);
        user.MustChangePassword = false;

        var keepHash = string.IsNullOrWhiteSpace(request.CurrentRefreshToken)
            ? null : tokenService.Hash(request.CurrentRefreshToken);

        var others = await refreshTokens.GetAllAsync(
            t => t.UserId == user.Id && t.RevokedAt == null && (keepHash == null || t.TokenHash != keepHash),
            cancellationToken: ct);

        var now = DateTime.UtcNow;
        foreach (var token in others) token.RevokedAt = now;

        await audit.LogAsync(user.Id, "password_change", "app_user", user.Id,
            new { revokedSessions = others.Count }, ct);
        await unitOfWork.SaveChangesAsync(ct);
    }

    public async Task<CurrentUserResponse> GetCurrentUserAsync(CancellationToken ct = default)
    {
        var user = await GetActiveCurrentUserAsync(withProfile: true, ct);
        return authMapper.ToCurrentUserResponse(user);
    }

    private async Task<AppUser> GetActiveCurrentUserAsync(bool withProfile, CancellationToken ct)
    {
        var guid = currentUser.UserGuid;
        var user = withProfile
            ? await users.GetByAsync(u => u.Guid == guid, include: WithProfile, cancellationToken: ct)
            : await users.GetByAsync(u => u.Guid == guid, ct);

        if (user is null || !user.IsActive)
            throw new UnauthorizedException("Account not found or deactivated.");
        return user;
    }
}
