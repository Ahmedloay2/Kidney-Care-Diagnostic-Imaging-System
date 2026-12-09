using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Imaging;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

[ApiController]
[Route("api/v1/studies")]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class StudiesController(IStudyImportService importService) : ControllerBase
{
    [HttpPost("sync")]
    [Authorize(Roles = "Doctor,Receptionist")]
    [ProducesResponseType<ApiResponse<SyncStudiesResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status502BadGateway)]
    public async Task<ActionResult<ApiResponse<SyncStudiesResponse>>> Sync(CancellationToken ct) =>
        Ok(ApiResponse<SyncStudiesResponse>.SuccessResponse(await importService.SyncAsync(ct), "Sync finished."));

    
    [HttpGet]
    [Authorize(Roles = "Doctor,Receptionist,Admin")]
    [ProducesResponseType<ApiResponse<StudyListResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<ApiResponse<StudyListResponse>>> GetAll(
        [FromQuery] string? patient,
        [FromQuery] string? status,
        CancellationToken ct) =>
        Ok(ApiResponse<StudyListResponse>.SuccessResponse(await importService.ListStudiesAsync(patient, status, ct)));

    [HttpGet("{studyUid}")]
    [Authorize(Roles = "Doctor,Receptionist,Admin,Patient")]
    [ProducesResponseType<ApiResponse<StudyDetailResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<StudyDetailResponse>>> GetByUid(string studyUid, CancellationToken ct) =>
        Ok(ApiResponse<StudyDetailResponse>.SuccessResponse(await importService.GetStudyDetailAsync(studyUid, ct)));

    [HttpPatch("{studyUid}")]
    [Authorize(Roles = "Doctor")]
    [ProducesResponseType<ApiResponse<StudyDetailResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<StudyDetailResponse>>> Reassign(
        string studyUid,
        [FromBody] ReassignStudyRequest request,
        CancellationToken ct) =>
        Ok(ApiResponse<StudyDetailResponse>.SuccessResponse(
            await importService.ReassignStudyAsync(studyUid, request, ct),
            "Study reassigned successfully."));
}