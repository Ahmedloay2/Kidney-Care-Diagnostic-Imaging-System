using IdempotentAPI.Cache.DistributedCache.Extensions.DependencyInjection;
using IdempotentAPI.Extensions.DependencyInjection;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.OpenApi;
using NephroCare.Api.Common;
using NephroCare.Application.Exceptions;
using NephroCare.Filters;
using NephroCare.Middlewares;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace NephroCare.Extensions;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddPresentation(this IServiceCollection services)
    {
        services.AddScoped<NephroCare.Middlewares.PasswordGateMiddleware>();

        services.AddControllers()
                .AddJsonOptions(o =>
                {
                    o.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower;
                    o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.SnakeCaseLower));
                })
                .ConfigureApiBehaviorOptions(o =>
                {
                    // Throw so GlobalExceptionHandler writes the 422 ProblemDetails.
                    o.InvalidModelStateResponseFactory = ctx =>
                        throw new ValidationException(ctx.ModelState
                            .Where(e => e.Value is { Errors.Count: > 0 })
                            .ToDictionary(
                                e => JsonNamingPolicy.SnakeCaseLower.ConvertName(e.Key),
                                e => e.Value!.Errors.Select(x => string.IsNullOrWhiteSpace(x.ErrorMessage)
                                    ? "Invalid value." : x.ErrorMessage).ToArray()));
                });

        services.PostConfigure<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme, o =>
        {
            o.Events = new JwtBearerEvents
            {
                OnChallenge = async ctx =>
                {
                    ctx.HandleResponse();
                    await ProblemResponses.WriteAsync(ctx.HttpContext, StatusCodes.Status401Unauthorized,
                        "Unauthorized", "Authentication is required or the token is invalid.");
                },
                OnForbidden = ctx => ProblemResponses.WriteAsync(ctx.HttpContext, StatusCodes.Status403Forbidden,
                    "Forbidden", "You do not have access to this resource.")
            };
        });

        services.AddSwagger();
        services.AddExceptionHandler<GlobalExceptionHandler>();
        services.AddProblemDetails();

        services.AddIdempotentAPI(new IdempotentAPI.Core.IdempotencyOptions
        {
            ExpireHours = 1
        });
        services.AddDistributedMemoryCache();

        services.AddIdempotentAPIUsingDistributedCache();

        services.AddCors(options =>
        {
            options.AddPolicy("Dev", policy =>
                policy.WithOrigins("http://localhost:5173")
                      .AllowAnyHeader()
                      .AllowAnyMethod());
        });

        return services;
    }

    private static IServiceCollection AddSwagger(this IServiceCollection services)
    {
        services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo { Title = "My API", Version = "v1" });

            // 1. Define the JWT Bearer scheme
            options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Name = "Authorization",
                Type = SecuritySchemeType.Http,
                Scheme = "Bearer",
                BearerFormat = "JWT",
                In = ParameterLocation.Header,
                Description = "Enter your raw JWT token below."
            });

            options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
            {
                [new OpenApiSecuritySchemeReference("Bearer", document)] = new List<string>()
            });


            // Register the custom Idempotency Header Filter
            options.OperationFilter<IdempotencyHeaderFilter>();
        });

        return services;
    }
}
