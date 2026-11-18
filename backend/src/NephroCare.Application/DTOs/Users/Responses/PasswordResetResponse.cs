namespace NephroCare.Application.DTOs.Users;

public class PasswordResetResponse { 
    public Guid Id { get; set; }
    public bool PasswordReset { get; set; }
    public bool MustChangePassword { get; set; } 
}
