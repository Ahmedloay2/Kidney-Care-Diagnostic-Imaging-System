namespace NephroCare.Application.DTOs.Auth;

public class CurrentUserResponse
{
    public Guid Id { get; set; }
    public string Phone { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public bool MustChangePassword { get; set; }
}
