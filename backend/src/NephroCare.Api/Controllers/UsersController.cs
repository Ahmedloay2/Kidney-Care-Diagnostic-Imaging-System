using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

[ApiController]
[Route("api/v1/users")]
[Authorize(Roles = "Admin")]                                  // spec: admin only (was Admin,Receptionist on reads)
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class UsersController(IUsersService usersService) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<ApiResponse<PagedResult<UserResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<PagedResult<UserResponse>>>> GetUsers(
        [FromQuery] UserListQuery query, CancellationToken ct) =>
        Ok(ApiResponse<PagedResult<UserResponse>>.SuccessResponse(await usersService.GetUsersAsync(query, ct)));

    [HttpPost]
    [ProducesResponseType<ApiResponse<UserResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<UserResponse>>> CreateUser(
        [FromBody] CreateUserRequest request, CancellationToken ct)
    {
        var result = await usersService.CreateUserAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<UserResponse>.SuccessResponse(result, "User created.", StatusCodes.Status201Created));
    }

    [HttpGet("{userId:guid}")]
    [ProducesResponseType<ApiResponse<UserResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<UserResponse>>> GetUser(Guid userId, CancellationToken ct) =>
        Ok(ApiResponse<UserResponse>.SuccessResponse(await usersService.GetUserAsync(userId, ct)));

    [HttpPatch("{userId:guid}")]
    [ProducesResponseType<ApiResponse<UserResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<UserResponse>>> PatchUser(
        Guid userId, [FromBody] PatchUserRequest request, CancellationToken ct) =>
        Ok(ApiResponse<UserResponse>.SuccessResponse(await usersService.PatchUserAsync(userId, request, ct), "User updated."));

    [HttpPost("{userId:guid}/deactivate")]
    [ProducesResponseType<ApiResponse<UserStatusResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ApiResponse<UserStatusResponse>>> Deactivate(Guid userId, CancellationToken ct) =>
        Ok(ApiResponse<UserStatusResponse>.SuccessResponse(await usersService.DeactivateAsync(userId, ct), "User deactivated."));

    [HttpPost("{userId:guid}/reactivate")]
    [ProducesResponseType<ApiResponse<UserStatusResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<UserStatusResponse>>> Reactivate(Guid userId, CancellationToken ct) =>
        Ok(ApiResponse<UserStatusResponse>.SuccessResponse(await usersService.ReactivateAsync(userId, ct), "User reactivated."));

    [HttpPost("{userId:guid}/reset-password")]
    [ProducesResponseType<ApiResponse<PasswordResetResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<PasswordResetResponse>>> ResetPassword(Guid userId, CancellationToken ct) =>
        Ok(ApiResponse<PasswordResetResponse>.SuccessResponse(await usersService.ResetPasswordAsync(userId, ct), "Password reset."));
}
