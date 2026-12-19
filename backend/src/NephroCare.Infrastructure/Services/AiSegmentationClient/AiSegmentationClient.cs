using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.Configuration;
using NephroCare.Application.DTOs.Cdss.Responses;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Infrastructure.Services;

public class AiSegmentationClient : IAiSegmentationClient
{
    private readonly HttpClient _http;
    private readonly IConfiguration _config;

    public AiSegmentationClient(HttpClient http, IConfiguration config)
    {
        _http = http;
        _config = config;
    }

    public async Task StartAsync(string jobId, string studyUid, CancellationToken ct)
    {
        var body = new Dictionary<string, string?>
        {
            ["job_id"] = jobId,
            ["study_uid"] = studyUid,
            ["model_version"] = _config["AiService:ModelVersion"] ?? "segresnet-v1",
            ["callback_url"] = $"{_config["AiService:CallbackBaseUrl"]}/api/v1/internal/cdss/jobs/{jobId}/result"
        };
        try
        {
            using var response = await _http.PostAsJsonAsync("v1/jobs", body, ct);
            response.EnsureSuccessStatusCode();
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException)
        {
            throw new ExternalServiceException($"ai-service is unreachable: {e.Message}");
        }
    }

    public async Task<AiJob?> GetAsync(string jobId, CancellationToken ct)
    {
        try
        {
            using var response = await _http.GetAsync($"v1/jobs/{Uri.EscapeDataString(jobId)}", ct);
            if (response.StatusCode == HttpStatusCode.NotFound) return null;
            response.EnsureSuccessStatusCode();
            return await response.Content.ReadFromJsonAsync<AiJob>(ct);
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException)
        {
            throw new ExternalServiceException($"ai-service is unreachable: {e.Message}");
        }
    }
}