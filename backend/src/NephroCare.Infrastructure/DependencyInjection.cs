using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Infrastructure.Persistence;
using NephroCare.Infrastructure.Persistence.Repositories;
using NephroCare.Infrastructure.Services;
using NephroCare.Infrastructure.Services.Auth;
using NephroCare.Infrastructure.Services.Hl7;
using NephroCare.Infrastructure.Services.Pdf;
using NephroCare.Infrastructure.BackgroundJobs;
using System.Text;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("Default")
            ?? BuildDefaultConnectionString(configuration);

        services.AddDbContext<AppDbContext>(o =>
            o.UseNpgsql(connectionString)
             .UseSnakeCaseNamingConvention());

        services.AddHttpContextAccessor();
        services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddScoped<ITokenService, TokenService>();
        services.AddScoped<IPasswordHasher, PasswordHasher>();
        services.AddScoped<IPasswordPolicy, PasswordPolicy>();
        services.AddScoped<ICurrentUserService, CurrentUserService>();
        services.AddScoped<IAuditService, AuditService>();   // adjust namespace to wherever yours lives
        services.AddSingleton<IClock, ClinicClock>();
        services.AddScoped<IHl7Outbox, NoOpHl7Outbox>();
        services.AddScoped<IAppointmentTransitions, AppointmentTransitions>();
        services.AddScoped<ISessionTransitions, SessionTransitions>();
        services.AddScoped<IReportTransitions, ReportTransitions>();
        services.AddSingleton<IPdfRenderer, QuestPdfRenderer>();
        services.AddScoped<IInvoiceStore, InvoiceStore>();
        
        services.AddHostedService<AppointmentNoShowJob>();
        services.AddHostedService<DialysisTopUpJob>();
        services.AddHostedService<CdssStartupRecovery>();
        services.AddHttpClient<IAiSegmentationClient, AiSegmentationClient>(c =>
        {
            c.BaseAddress = new Uri(configuration["AiService:BaseUrl"] ?? "http://ai-service:8000");
            c.DefaultRequestHeaders.Add("X-Internal-Secret", configuration["AiService:InternalSecret"]);
        });
        services.AddJwtAuthentication(configuration);

        return services;
    }

    private static string BuildDefaultConnectionString(IConfiguration configuration)
    {
        var host = configuration["POSTGRES_HOST"] ?? "localhost";
        var port = configuration["POSTGRES_PORT"] ?? "5432";
        var database = configuration["POSTGRES_DB"] ?? "nephrocare";
        var user = configuration["POSTGRES_USER"] ?? "nephrocare";
        var password = configuration["POSTGRES_PASSWORD"] ?? "strongest_password_ever_12345";

        return $"Host={host};Port={port};Database={database};Username={user};Password={password}";
    }

    private static IServiceCollection AddJwtAuthentication(this IServiceCollection services, IConfiguration config)
    {
        services.AddOptions<JwtSettings>()
            .BindConfiguration(JwtSettings.SectionName)
            .Validate(j => Encoding.UTF8.GetByteCount(j.Key) >= 32, "Jwt:Key must be at least 32 bytes.")
            .Validate(j => j.ExpiryMinutes is > 0 and <= 60, "Jwt:ExpiryMinutes must be 1 to 60.")
            .Validate(j => j.RefreshTokenExpiryDays > 0, "Jwt:RefreshTokenExpiryDays must be above 0.")
            .ValidateOnStart();

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer();

        services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IOptions<JwtSettings>>((o, settings) =>
            {
                var jwt = settings.Value;
                o.MapInboundClaims = false;                       // keep "sub" and "role" as issued
                o.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = jwt.Issuer,
                    ValidAudience = jwt.Audience,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
                    RoleClaimType = "role",
                    NameClaimType = "sub",
                    ClockSkew = TimeSpan.FromSeconds(30)
                };
            });

        return services;
    }
}