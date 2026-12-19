using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Exceptions;
using NephroCare.Middlewares;

namespace NephroCare.Extensions;

public static class ApiErrorHandlingExtensions
{
    public static IServiceCollection AddApiErrorHandling(this IServiceCollection services)
    {
        services.AddExceptionHandler<GlobalExceptionHandler>();
        services.AddProblemDetails();
        services.Configure<ApiBehaviorOptions>(options =>
        {
            options.InvalidModelStateResponseFactory = ctx =>
            {
                var errors = ctx.ModelState
                    .Where(e => e.Value?.Errors.Count > 0)
                    .ToDictionary(
                        e => string.IsNullOrEmpty(e.Key) ? "request" : e.Key,
                        e => e.Value!.Errors
                            .Select(x => string.IsNullOrEmpty(x.ErrorMessage) ? "Invalid value." : x.ErrorMessage)
                            .ToArray());

                throw new ValidationException(errors);
            };
        });

        return services;
    }
}