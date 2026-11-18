using System.ComponentModel.DataAnnotations;

namespace NephroCare.Application.DTOs.Auth.Requrests;

public class ChangePasswordRequest
{
    [Required(ErrorMessage = "Current password is required.")]
    [StringLength(128, ErrorMessage = "Current password is too long.")]
    public string CurrentPassword { get; set; } = string.Empty;

    // 8+ characters per the spec. 72 is the practical bcrypt input limit.
    // "Not the default password" and "not the phone number" are checked in AuthService.
    [Required(ErrorMessage = "New password is required.")]
    [StringLength(72, MinimumLength = 8, ErrorMessage = "Password must be between 8 and 72 characters.")]
    public string NewPassword { get; set; } = string.Empty;

    /// <summary>
    /// The caller's own refresh token. It stays valid; every other refresh token of the user is revoked.
    /// </summary>
    [StringLength(256, ErrorMessage = "Refresh token is too long.")]
    public string? CurrentRefreshToken { get; set; }
}
