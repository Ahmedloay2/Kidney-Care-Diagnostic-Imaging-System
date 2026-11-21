using NephroCare.Application.DTOs.Patients;
using NephroCare.Application.DTOs.Users;

namespace NephroCare.Application.Interfaces.IServices;

public interface IPatientsService
{
    Task<PatientResponse> RegisterAsync(CreatePatientRequest request, CancellationToken ct = default);
    Task<PagedResult<PatientResponse>> SearchAsync(PatientListQuery query, CancellationToken ct = default);
    Task<PatientResponse> GetAsync(Guid userId, CancellationToken ct = default);
    Task<PatchPatientResponse> PatchAsync(Guid userId, PatchPatientRequest request, CancellationToken ct = default);
    Task<PasswordResetResponse> ResetPasswordAsync(Guid userId, CancellationToken ct = default);
    Task<PatientStatusResponse> DeactivateAsync(Guid userId, CancellationToken ct = default);
    Task<PatientStatusResponse> ReactivateAsync(Guid userId, CancellationToken ct = default);
    Task<PatientChartResponse> GetChartAsync(Guid userId, CancellationToken ct = default);
}
