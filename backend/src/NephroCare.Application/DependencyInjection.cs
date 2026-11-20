using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using NephroCare.Application.Common;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Services;
using NephroCare.Application.Services.Auth;
using NephroCare.Application.Services.Patients;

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

        services.AddScoped<PatientRecordsReader>();
        services.AddScoped<IPatientsService, PatientsService>();
        services.AddScoped<IPatientPortalService, PatientPortalService>();
        // Hemodialysis replaces this with its session re-placement routine
        services.AddScoped<IInfectionStatusChangeHandler, NoOpInfectionStatusChangeHandler>();

        return services;
    }
}