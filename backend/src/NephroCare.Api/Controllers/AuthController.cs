using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Auth.Requrests;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.DTOs.Auth;
namespace NephroCare.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController(IAuthService authService) : ControllerBase
{
    /// <summary>Phone and password; returns tokens and must_change_password.</summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType<ApiResponse<AuthTokensResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<AuthTokensResponse>>> Login(
        [FromBody] LoginRequest request, CancellationToken ct)
    {
        var result = await authService.LoginAsync(request, ct);
        return Ok(ApiResponse<AuthTokensResponse>.SuccessResponse(result, "Login successful."));
    }

    /// <summary>Rotates the refresh token and returns a new token pair.</summary>
    [HttpPost("refresh")]
    [AllowAnonymous]
    [ProducesResponseType<ApiResponse<AuthTokensResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<AuthTokensResponse>>> Refresh(
        [FromBody] RefreshTokenRequest request, CancellationToken ct)
    {
        var result = await authService.RefreshAsync(request, ct);
        return Ok(ApiResponse<AuthTokensResponse>.SuccessResponse(result, "Token refreshed."));
    }

    /// <summary>Revokes the given refresh token.</summary>
    [HttpPost("logout")]
    [Authorize]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<object>>> Logout(
        [FromBody] LogoutRequest request, CancellationToken ct)
    {
        await authService.LogoutAsync(request, ct);
        return Ok(ApiResponse<object>.SuccessResponse(message: "Logged out successfully."));
    }

    /// <summary>Sets a new password, clears the flag, revokes other sessions.</summary>
    [HttpPost("change-password")]
    [Authorize]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<object>>> ChangePassword(
        [FromBody] ChangePasswordRequest request, CancellationToken ct)
    {
        await authService.ChangePasswordAsync(request, ct);
        return Ok(ApiResponse<object>.SuccessResponse(message: "Password changed successfully."));
    }

    /// <summary>Current user, role and name.</summary>
    [HttpGet("me")]
    [Authorize]
    [ProducesResponseType<ApiResponse<CurrentUserResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<CurrentUserResponse>>> Me(CancellationToken ct)
    {
        var result = await authService.GetCurrentUserAsync(ct);
        return Ok(ApiResponse<CurrentUserResponse>.SuccessResponse(result));
    }
}
