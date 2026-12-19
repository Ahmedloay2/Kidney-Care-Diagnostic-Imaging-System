using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Auth;
using Microsoft.AspNetCore.Http;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace NephroCare.Infrastructure.Services.Auth;

public class CurrentUserService : ICurrentUserService
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public CurrentUserService(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    ///<inheritdoc/>
    public Guid UserGuid
    {
        get
        {
            var subClaim = _httpContextAccessor.HttpContext?.User
                .FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? _httpContextAccessor.HttpContext?.User
                .FindFirst(JwtRegisteredClaimNames.Sub)?.Value;

            if (!Guid.TryParse(subClaim, out var guid))
                throw new UnauthorizedAccessException("Invalid or missing user identity in token.");

            return guid;
        }
    }

    ///<inheritdoc/>
    public string? Role => _httpContextAccessor.HttpContext?.User.FindFirst("role")?.Value
                        ?? _httpContextAccessor.HttpContext?.User.FindFirst(ClaimTypes.Role)?.Value;

    ///<inheritdoc/>
    public bool IsAuthenticated => _httpContextAccessor.HttpContext?.User
        .Identity?.IsAuthenticated ?? false;

    ///<inheritdoc/>
    public bool HasClaim(string type, string value)
    {
        return _httpContextAccessor.HttpContext?.User?
            .HasClaim(type, value) ?? false;
    }
}