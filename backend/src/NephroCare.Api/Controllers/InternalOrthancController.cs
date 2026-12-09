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
public class InternalOrthancController(IStudyImportService importService, IOptions<OrthancSettings> options) : ControllerBase
{
    [HttpPost("stable-study")]
    [ProducesResponseType<ApiResponse<ImportResultResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status502BadGateway)]
    public async Task<ActionResult<ApiResponse<ImportResultResponse>>> StableStudy(
        [FromHeader(Name = "shared-secret")] string? secret,
        [FromBody] StableStudyRequest request, CancellationToken ct)
    {
        if (!SecretMatches(secret)) throw new UnauthorizedException("Invalid shared secret.");

        var result = await importService.ImportFromNotificationAsync(request.OrthancId.Trim(), ct);
        return Ok(ApiResponse<ImportResultResponse>.SuccessResponse(result));
    }

    private bool SecretMatches(string? provided)
    {
        var expected = options.Value.SharedSecret;
        if (string.IsNullOrEmpty(expected) || string.IsNullOrEmpty(provided)) return false;
        return CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(expected), Encoding.UTF8.GetBytes(provided));
    }
}