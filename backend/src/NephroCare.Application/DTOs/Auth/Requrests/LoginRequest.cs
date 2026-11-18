using System.ComponentModel.DataAnnotations;

namespace NephroCare.Application.DTOs.Auth.Requrests;

public class LoginRequest
{
    [Required(ErrorMessage = "Phone is required.")]
    [StringLength(32, ErrorMessage = "Phone is too long.")]
    public string Phone { get; set; } = string.Empty;

    // No minimum length on login: the password policy is not revealed to anonymous callers.
    [Required(ErrorMessage = "Password is required.")]
    [StringLength(128, ErrorMessage = "Password is too long.")]
    public string Password { get; set; } = string.Empty;
}
