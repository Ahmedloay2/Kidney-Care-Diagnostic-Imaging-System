namespace NephroCare.Application.DTOs.Users;

public class UserResponse
{
    public Guid Id { get; set; }                  // public uuid, not the internal int
    public string Phone { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string? Name { get; set; }
    public bool IsActive { get; set; }
    public bool MustChangePassword { get; set; }
}
