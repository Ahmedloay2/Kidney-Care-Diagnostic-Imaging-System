using NephroCare.Application.DTOs.Cdss.Responses;

namespace NephroCare.Application.Interfaces.IServices;

public interface ICdssService
{
    Task<(CdssResponse Result, bool Started)> StartAsync(string studyUid, CancellationToken ct);
    Task<CdssResponse> GetAsync(string studyUid, CancellationToken ct);
    Task<CdssResponse> RerunAsync(string studyUid, CancellationToken ct);
    Task<CdssResponse> ReviewAsync(string studyUid, string decision, CancellationToken ct);
    Task<string> GetMaskPathAsync(string studyUid, CancellationToken ct);
    Task HandleCallbackAsync(string jobId, AiJob job, CancellationToken ct);
}