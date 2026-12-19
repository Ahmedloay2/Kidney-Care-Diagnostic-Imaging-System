using NephroCare.Application.DTOs.Auth;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Application.Mappers.Mappings;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers;

/// <summary>
/// Manual mapping for the auth module. The user must be loaded with Staff and Patient
/// (the full name lives on one of them).
/// </summary>
public sealed class AuthMapper : IAuthMapper
{
    public string ResolveFullName(AppUser user) =>
        user.Staff?.FullName ?? user.Patient?.FullName ?? string.Empty;

    public CurrentUserResponse ToCurrentUserResponse(AppUser user) => new()
    {
        Id = user.Guid,
        Phone = user.Phone,
        Role = user.Role.ToApiName(),
        FullName = ResolveFullName(user),
        MustChangePassword = user.MustChangePassword
    };

    public AuthTokensResponse ToAuthTokensResponse(
        AppUser user,
        AccessTokenResult access,
        string rawRefreshToken,
        DateTime refreshExpiresAtUtc) => new()
    {
        AccessToken = access.Token,
        AccessTokenExpiresAtUtc = access.ExpiresAtUtc,
        RefreshToken = rawRefreshToken,
        RefreshTokenExpiresAtUtc = refreshExpiresAtUtc,
        MustChangePassword = user.MustChangePassword,
        User = ToCurrentUserResponse(user)
    };
}
