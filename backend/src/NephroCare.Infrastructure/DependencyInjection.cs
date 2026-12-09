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
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Common;
using NephroCare.Infrastructure.Services.Orthanc;
using NephroCare.Infrastructure.Settings;
using System.Text;
using System.Net.Http.Headers;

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
        services.AddOptions<Hl7Settings>().BindConfiguration(Hl7Settings.SectionName);
        services.AddScoped<IHl7Outbox, Hl7Outbox>();
        services.AddSingleton<IHl7Sender, MllpClient>();
        services.AddScoped<IAppointmentTransitions, AppointmentTransitions>();
        services.AddScoped<ISessionTransitions, SessionTransitions>();
        services.AddScoped<IReportTransitions, ReportTransitions>();
        services.AddSingleton<IPdfRenderer, QuestPdfRenderer>();
        services.AddScoped<IInvoiceStore, InvoiceStore>();
        services.AddScoped<IHl7MessageStore, Hl7MessageStore>();

        return services;
    }

    /// <summary>
    /// What only the API process needs: JWT authentication and the background jobs. Kept out of
    /// AddInfrastructure so the HL7 worker, which shares the rest, does not run the jobs a second time.
    /// </summary>
    public static IServiceCollection AddApiInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddHostedService<AppointmentNoShowJob>();
        services.AddHostedService<DialysisTopUpJob>();
        services.AddHostedService<CdssStartupRecovery>();
        services.AddHttpClient<IAiSegmentationClient, AiSegmentationClient>(c =>
        {
            c.BaseAddress = new Uri(configuration["AiService:BaseUrl"] ?? "http://ai-service:8000");
            c.DefaultRequestHeaders.Add("X-Internal-Secret", configuration["AiService:InternalSecret"]);
        });

        services.AddHttpClient<IAiSegmentationClient, AiSegmentationClient>(c =>
        {
            c.BaseAddress = new Uri(configuration["AiService:BaseUrl"] ?? "http://ai-service:8000");
            c.DefaultRequestHeaders.Add("X-Internal-Secret", configuration["AiService:InternalSecret"]);
        });

        services.AddOptions<OrthancSettings>().Configure(o =>
        {
            o.BaseUrl = configuration["ORTHANC_URL"] ?? configuration["Orthanc:Url"] ?? configuration["Orthanc:BaseUrl"] ?? o.BaseUrl;
            o.User = configuration["ORTHANC_USER"] ?? configuration["Orthanc:User"] ?? o.User;
            o.Password = configuration["ORTHANC_PASSWORD"] ?? configuration["Orthanc:Password"] ?? o.Password;
            o.SharedSecret = configuration["ORTHANC_SHARED_SECRET"] ?? configuration["Orthanc:SharedSecret"] ?? o.SharedSecret;
        });

        services.AddHttpClient<IOrthancClient, OrthancClient>((sp, client) =>
        {
            var s = sp.GetRequiredService<IOptions<OrthancSettings>>().Value;
            client.BaseAddress = new Uri(s.BaseUrl.TrimEnd('/') + "/");
            client.Timeout = TimeSpan.FromSeconds(120);
            var token = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{s.User}:{s.Password}"));
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", token);
        });

        services.AddHttpClient("Orthanc", (sp, client) =>
        {
            var s = sp.GetRequiredService<IOptions<OrthancSettings>>().Value;
            client.BaseAddress = new Uri(s.BaseUrl.TrimEnd('/') + "/");
            client.Timeout = TimeSpan.FromSeconds(60);
            var token = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{s.User}:{s.Password}"));
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", token);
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