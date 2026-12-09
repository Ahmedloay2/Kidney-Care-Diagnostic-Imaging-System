using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Imaging;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

/// <summary>Called by Orthanc itself, never by the frontend. Protected by a shared secret header.</summary>
[ApiController]
[Route("api/v1/internal/orthanc")]
[AllowAnonymous]
public class InternalOrthancController(
    IServiceScopeFactory scopeFactory,
    IOptions<OrthancSettings> options,
    ILogger<InternalOrthancController> logger) : ControllerBase
{
    [HttpPost("stable-study")]
    [ProducesResponseType(StatusCodes.Status202Accepted)]    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public IActionResult StableStudy(
        [FromHeader(Name = "shared-secret")] string? secret,
        [FromBody] StableStudyRequest request)
    {
        if (!SecretMatches(secret)) throw new UnauthorizedException("Invalid shared secret.");

        var orthancId = request.OrthancId.Trim();

        _ = Task.Run(async () =>
        {
            try
            {
                using var scope = scopeFactory.CreateScope();
                var importService = scope.ServiceProvider.GetRequiredService<IStudyImportService>();
                await importService.ImportFromNotificationAsync(orthancId, CancellationToken.None);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Background import failed for Orthanc study {OrthancId}", orthancId);
            }
        });

        return Accepted(ApiResponse<object>.SuccessResponse(new { result = "accepted" }));
    }

    private bool SecretMatches(string? provided)
    {
        var expected = options.Value.SharedSecret;
        if (string.IsNullOrEmpty(expected) || string.IsNullOrEmpty(provided)) return false;
        return CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(expected), Encoding.UTF8.GetBytes(provided));
    }
}