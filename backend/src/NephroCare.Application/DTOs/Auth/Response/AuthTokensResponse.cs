namespace NephroCare.Application.DTOs.Auth;

public class AuthTokensResponse
{
    public string AccessToken { get; set; } = string.Empty;
    public DateTime AccessTokenExpiresAtUtc { get; set; }
    public string RefreshToken { get; set; } = string.Empty;
    public DateTime RefreshTokenExpiresAtUtc { get; set; }
    public bool MustChangePassword { get; set; }
    public CurrentUserResponse User { get; set; } = new();
}
