using NephroCare.Application.DTOs.Hemodialysis;
using NephroCare.Application.DTOs.Users;

namespace NephroCare.Application.Interfaces.IServices;

public interface IDialysisSessionsService
{
    // items are SessionResponse for doctors/nurses and SessionBriefResponse for receptionists
    Task<PagedResult<object>> GetSessionsAsync(SessionListQuery query, CancellationToken ct = default);
    Task<PagedResult<object>> GetTodayAsync(DateQuery query, CancellationToken ct = default);
    Task<SessionResponse> GetSessionAsync(Guid sessionId, CancellationToken ct = default);

    Task<SessionResponse> StartAsync(Guid sessionId, CancellationToken ct = default);
    Task<SessionResponse> RecordAsync(Guid sessionId, RecordVitalsRequest request, CancellationToken ct = default);
    Task<SessionResponse> CompleteAsync(Guid sessionId, CancellationToken ct = default);
    Task<SessionResponse> MarkMissedAsync(Guid sessionId, MissedSessionRequest request, CancellationToken ct = default);
    Task<SessionResponse> MoveAsync(Guid sessionId, MoveSessionRequest request, CancellationToken ct = default);
    Task<object> CancelAsync(Guid sessionId, CancelSessionRequest request, CancellationToken ct = default);
}