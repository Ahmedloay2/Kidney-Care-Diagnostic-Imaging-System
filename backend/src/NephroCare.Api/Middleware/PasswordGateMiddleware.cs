using Microsoft.AspNetCore.Authorization;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Common;
using NephroCare.Domain.Entities;

namespace NephroCare.Middlewares;

public class PasswordGateMiddleware(IRepository<AppUser> users, ICurrentUserService currentUser) : IMiddleware
{
    private static readonly string[] AllowedWhilePending =
        ["/api/v1/auth/change-password", "/api/v1/auth/logout", "/api/v1/auth/me"];

    public async Task InvokeAsync(HttpContext context, RequestDelegate next)
    {
        if (context.GetEndpoint()?.Metadata.GetMetadata<IAllowAnonymous>() is not null
            || !currentUser.IsAuthenticated)
        {
            await next(context);
            return;
        }

        var guid = currentUser.UserGuid;
        var user = await users.GetByAsync(u => u.Guid == guid, context.RequestAborted);

        if (user is null || !user.IsActive)
        {
            await Reject(context, StatusCodes.Status401Unauthorized, "Unauthorized", "Account not found or deactivated.");
            return;
        }

        if (user.MustChangePassword &&
            !AllowedWhilePending.Any(p => context.Request.Path.StartsWithSegments(p, StringComparison.OrdinalIgnoreCase)))
        {
            await Reject(context, StatusCodes.Status403Forbidden, "Password change required",
                "You must change your password before using the system.");
            return;
        }

        await next(context);
    }

    private static async Task Reject(HttpContext ctx, int status, string title, string detail)
    {
        ctx.Response.StatusCode = status;
        await ctx.Response.WriteAsJsonAsync(new CustomProblemDetails
        {
            Status = status,
            Title = title,
            Detail = detail,
            Instance = ctx.Request.Path,
            TraceId = ctx.TraceIdentifier
        });
    }
}