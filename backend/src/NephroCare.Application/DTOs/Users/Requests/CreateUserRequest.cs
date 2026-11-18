using System.ComponentModel.DataAnnotations;

namespace NephroCare.Application.DTOs.Users;

public class CreateUserRequest
{
    [Required, StringLength(120)]
    public string Name { get; set; } = string.Empty;

    [Required, StringLength(20)]
    public string Phone { get; set; } = string.Empty;

    [Required, StringLength(16)]
    public string Role { get; set; } = string.Empty;
}
