using NephroCare.Application.DTOs.Hemodialysis;
using NephroCare.Application.DTOs.Users;

namespace NephroCare.Application.Interfaces.IServices;

public interface IDialysisPlansService
{
    Task<PagedResult<PlanResponse>> GetPlansAsync(PlanListQuery query, CancellationToken ct = default);
    Task<PlanDetailResponse> GetPlanAsync(Guid planId, CancellationToken ct = default);
    Task<PlanCreatedResponse> CreateAsync(CreatePlanRequest request, CancellationToken ct = default);
    Task<PlanResponse> PatchAsync(Guid planId, PatchPlanRequest request, CancellationToken ct = default);
    Task<PlanResponse> StopAsync(Guid planId, CancellationToken ct = default);
    Task<GenerateSessionsResponse> GenerateSessionsAsync(Guid planId, CancellationToken ct = default);
    Task<object> AddMakeupSessionAsync(Guid planId, MakeupSessionRequest request, CancellationToken ct = default);
    Task<DialysisSummaryResponse> GetPatientSummaryAsync(Guid patientId, CancellationToken ct = default);
}