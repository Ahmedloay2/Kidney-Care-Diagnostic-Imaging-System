// Application/Interfaces/Auth/IPasswordPolicy.cs
namespace NephroCare.Application.Interfaces.Auth;

public interface IPasswordPolicy
{
    /// <summary>Throws ValidationException (422) listing every rule the password breaks.</summary>
    void EnsureValid(string password, string canonicalPhone, string property = "new_password");
}