using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Cdss.Responses;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Api.Controllers;

[ApiController]
[Route("api/v1")]
[Authorize(Roles = "Doctor")] 
public class CdssController : ControllerBase
{
    private readonly ICdssService _cdss;
    private readonly IConfiguration _config;

    public CdssController(ICdssService cdss, IConfiguration config)
    {
        _cdss = cdss;
        _config = config;
    }

    [HttpPost("studies/{studyUid}/cdss")]
    public async Task<IActionResult> Start(string studyUid, CancellationToken ct)
    {
        var (result, started) = await _cdss.StartAsync(studyUid, ct);
        return Reply(result, started ? 202 : 200);
    }

    [HttpGet("studies/{studyUid}/cdss")]
    public async Task<IActionResult> Get(string studyUid, CancellationToken ct) =>
        Reply(await _cdss.GetAsync(studyUid, ct));

    [HttpPost("studies/{studyUid}/cdss/rerun")]
    public async Task<IActionResult> Rerun(string studyUid, CancellationToken ct) =>
        Reply(await _cdss.RerunAsync(studyUid, ct), 202);

    [HttpPost("studies/{studyUid}/cdss/review")]
    public async Task<IActionResult> Review(string studyUid, ReviewRequest body, CancellationToken ct) =>
        Reply(await _cdss.ReviewAsync(studyUid, body.Decision, ct));

    [HttpGet("studies/{studyUid}/cdss/mask")]
    public async Task<IActionResult> Mask(string studyUid, CancellationToken ct) =>
        PhysicalFile(await _cdss.GetMaskPathAsync(studyUid, ct), "application/gzip", "mask.nii.gz");

    [HttpPost("internal/cdss/jobs/{jobId}/result")]
    [AllowAnonymous]
    public async Task<IActionResult> Callback(string jobId, AiJob job,
        [FromHeader(Name = "X-Internal-Secret")] string? secret, CancellationToken ct)
    {
        if (secret != _config["AiService:InternalSecret"]) throw new UnauthorizedException("Wrong secret");
        await _cdss.HandleCallbackAsync(jobId, job, ct);
        return Ok();
    }

    private IActionResult Reply(CdssResponse data, int code = 200) =>
        StatusCode(code, ApiResponse<CdssResponse>.SuccessResponse(data, null, code));
}