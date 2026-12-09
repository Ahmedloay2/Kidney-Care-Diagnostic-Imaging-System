using NephroCare.Application.DTOs.Cdss.Responses;

namespace NephroCare.Application.Interfaces.IServices;

public interface IAiSegmentationClient
{
    Task StartAsync(string jobId, string studyUid, CancellationToken ct);
    Task<AiJob?> GetAsync(string jobId, CancellationToken ct);
}