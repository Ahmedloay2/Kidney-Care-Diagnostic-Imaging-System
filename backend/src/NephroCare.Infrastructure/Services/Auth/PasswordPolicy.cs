// Application/Services/Auth/PasswordPolicy.cs
using Microsoft.Extensions.Options;
using NephroCare.Application.Common;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces.Auth;
using System.Text;

namespace NephroCare.Infrastructure.Services.Auth;

public class PasswordPolicy(IOptions<AuthSettings> options) : IPasswordPolicy
{
    private readonly string _default = options.Value.DefaultPassword;

    public void EnsureValid(string password, string canonicalPhone, string property = "new_password")
    {
        var errors = new List<string>();

        if (password.Length < 8)
            errors.Add("Password must be at least 8 characters.");
        if (Encoding.UTF8.GetByteCount(password) > 72)                       // bcrypt limit is bytes
            errors.Add("Password must be at most 72 bytes.");
        if (string.Equals(password, _default, StringComparison.Ordinal))
            errors.Add("Password cannot be the default password.");
        if (PhoneNumber.TryNormalize(password, out var asPhone) && asPhone == canonicalPhone)
            errors.Add("Password cannot be your phone number.");

        if (errors.Count > 0)
            throw new ValidationException(new Dictionary<string, string[]> { [property] = errors.ToArray() });
    }
}