using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using NephroCare.Application.Common;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Services;
using NephroCare.Application.Services.Auth;

namespace NephroCare.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<AuthSettings>()
            .BindConfiguration(AuthSettings.SectionName)
            .Validate(s => s.DefaultPassword.Length >= 8
                        && System.Text.Encoding.UTF8.GetByteCount(s.DefaultPassword) <= 72,
                      "Auth:DefaultPassword must be set (8 to 72 bytes).")
            .ValidateOnStart();

        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUsersService, UsersService>();
        services.AddScoped<IIcd10Service, Icd10Service>();

        return services;
    }
}