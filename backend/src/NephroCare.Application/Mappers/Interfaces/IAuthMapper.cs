using NephroCare.Application.DTOs.Auth;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Interfaces;

/// <summary>
/// Mapping for the auth module. The user must be loaded with Staff and Patient
/// (the full name lives on one of them).
/// </summary>
public interface IAuthMapper
{
    string ResolveFullName(AppUser user);

    CurrentUserResponse ToCurrentUserResponse(AppUser user);

    AuthTokensResponse ToAuthTokensResponse(
        AppUser user,
        AccessTokenResult access,
        string rawRefreshToken,
        DateTime refreshExpiresAtUtc);
}