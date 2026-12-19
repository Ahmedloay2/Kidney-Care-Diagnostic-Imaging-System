using System.ComponentModel.DataAnnotations;

namespace NephroCare.Application.DTOs.Auth.Requrests;

public class RefreshTokenRequest
{
    [Required(ErrorMessage = "Refresh token is required.")]
    [StringLength(256, ErrorMessage = "Refresh token is too long.")]
    public string RefreshToken { get; set; } = string.Empty;
}
