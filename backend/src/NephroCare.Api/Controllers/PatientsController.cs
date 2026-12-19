using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Patients;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.DTOs.Imaging;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Controllers;

[ApiController]
[Route("api/v1/patients")]
[Authorize]
[ProducesResponseType(StatusCodes.Status401Unauthorized)]
[ProducesResponseType(StatusCodes.Status403Forbidden)]
public class PatientsController(IPatientsService patientsService, IStudyImportService studyService) : ControllerBase
{
    /// <summary>Register a patient and create their login (default password, must change).</summary>
    [HttpPost]
    [Authorize(Roles = "Receptionist")]
    [ProducesResponseType<ApiResponse<PatientResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<PatientResponse>>> Register(
        [FromBody] CreatePatientRequest request, CancellationToken ct)
    {
        var result = await patientsService.RegisterAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created,
            ApiResponse<PatientResponse>.SuccessResponse(result, "Patient registered.", StatusCodes.Status201Created));
    }

    /// <summary>Search by exact national ID, phone, or name (Arabic spelling variants match).</summary>
    [HttpGet]
    [Authorize(Roles = "Receptionist,Doctor,Nurse")]
    [ProducesResponseType<ApiResponse<PagedResult<PatientResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<PagedResult<PatientResponse>>>> Search(
        [FromQuery] PatientListQuery query, CancellationToken ct) =>
        Ok(ApiResponse<PagedResult<PatientResponse>>.SuccessResponse(await patientsService.SearchAsync(query, ct)));

    [HttpGet("{userId:guid}")]
    [Authorize(Roles = "Receptionist,Doctor,Nurse,Patient")]
    [ProducesResponseType<ApiResponse<PatientResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<PatientResponse>>> Get(Guid userId, CancellationToken ct) =>
        Ok(ApiResponse<PatientResponse>.SuccessResponse(await patientsService.GetAsync(userId, ct)));

    /// <summary>Edit name, phone, insurance; vascular access and infection status are doctor only.</summary>
    [HttpPatch("{userId:guid}")]
    [Authorize(Roles = "Receptionist,Doctor")]
    [ProducesResponseType<ApiResponse<PatchPatientResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ApiResponse<PatchPatientResponse>>> Patch(
        Guid userId, [FromBody] PatchPatientRequest request, CancellationToken ct) =>
        Ok(ApiResponse<PatchPatientResponse>.SuccessResponse(
            await patientsService.PatchAsync(userId, request, ct), "Patient updated."));

    [HttpPost("{userId:guid}/reset-password")]
    [Authorize(Roles = "Receptionist")]
    [ProducesResponseType<ApiResponse<PasswordResetResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<PasswordResetResponse>>> ResetPassword(Guid userId, CancellationToken ct) =>
        Ok(ApiResponse<PasswordResetResponse>.SuccessResponse(
            await patientsService.ResetPasswordAsync(userId, ct), "Password reset."));

    [HttpPost("{userId:guid}/deactivate")]
    [Authorize(Roles = "Receptionist")]
    [ProducesResponseType<ApiResponse<PatientStatusResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ApiResponse<PatientStatusResponse>>> Deactivate(Guid userId, CancellationToken ct) =>
        Ok(ApiResponse<PatientStatusResponse>.SuccessResponse(
            await patientsService.DeactivateAsync(userId, ct), "Patient deactivated."));

    [HttpPost("{userId:guid}/reactivate")]
    [Authorize(Roles = "Receptionist")]
    [ProducesResponseType<ApiResponse<PatientStatusResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<PatientStatusResponse>>> Reactivate(Guid userId, CancellationToken ct) =>
        Ok(ApiResponse<PatientStatusResponse>.SuccessResponse(
            await patientsService.ReactivateAsync(userId, ct), "Patient reactivated."));

    /// <summary>Chart sections for the caller's role. The read is audited.</summary>
    [HttpGet("{userId:guid}/chart")]
    [Authorize(Roles = "Receptionist,Doctor,Nurse,Patient")]
    [ProducesResponseType<ApiResponse<PatientChartResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<PatientChartResponse>>> Chart(Guid userId, CancellationToken ct) =>
        Ok(ApiResponse<PatientChartResponse>.SuccessResponse(await patientsService.GetChartAsync(userId, ct)));

    [HttpGet("{userId:guid}/studies")]
    [Authorize(Roles = "Doctor,Receptionist,Admin,Nurse")]
    [ProducesResponseType<ApiResponse<List<StudyListItemResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApiResponse<List<StudyListItemResponse>>>> GetStudies(Guid userId, CancellationToken ct) =>
        Ok(ApiResponse<List<StudyListItemResponse>>.SuccessResponse(await studyService.GetPatientStudiesAsync(userId, ct)));
}
