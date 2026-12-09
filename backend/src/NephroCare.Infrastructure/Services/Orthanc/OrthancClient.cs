using System.Globalization;
using System.Net;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;

namespace NephroCare.Infrastructure.Services.Orthanc;

public class OrthancClient(HttpClient http, ILogger<OrthancClient> logger) : IOrthancClient
{
    public async Task<List<string>> ListStudyIdsAsync(CancellationToken ct = default)
    {
        using var ids = (await GetJsonAsync("studies", ct))
            ?? throw new ExternalServiceException("Orthanc returned no study list.");

        return ids.RootElement.EnumerateArray()
            .Select(e => e.GetString())
            .Where(s => !string.IsNullOrEmpty(s))
            .Select(s => s!)
            .ToList();
    }

    public async Task<OrthancStudyInfo?> GetStudyAsync(string orthancId, CancellationToken ct = default)
    {
        var id = Uri.EscapeDataString(orthancId);
        using var study = await GetJsonAsync($"studies/{id}", ct);
        if (study is null) return null;

        var root = study.RootElement;
        var uid = Tag(root, "MainDicomTags", "StudyInstanceUID") ?? "";
        var patientId = Tag(root, "PatientMainDicomTags", "PatientID") ?? "";
        DateOnly? date = DateOnly.TryParseExact(Tag(root, "MainDicomTags", "StudyDate"), "yyyyMMdd",
            CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed) ? parsed : null;

        // the modality, series description, and slice count live on the series
        var modalities = new List<string>();
        string? seriesDescription = null;
        var sliceCount = 0;

        using var series = await GetJsonAsync($"studies/{id}/series", ct);
        if (series is not null)
        {
            foreach (var s in series.RootElement.EnumerateArray())
            {
                JsonElement target = default;
                JsonDocument? detail = null;

                if (s.ValueKind == JsonValueKind.Object)
                    target = s;
                else if (s.ValueKind == JsonValueKind.String)
                {
                    detail = await GetJsonAsync($"series/{Uri.EscapeDataString(s.GetString()!)}", ct);
                    if (detail is not null) target = detail.RootElement;
                }

                if (target.ValueKind == JsonValueKind.Object)
                {
                    var modality = Tag(target, "MainDicomTags", "Modality");
                    if (!string.IsNullOrWhiteSpace(modality))
                        modalities.Add(modality.Trim().ToUpperInvariant());

                    seriesDescription ??= Tag(target, "MainDicomTags", "SeriesDescription");

                    if (target.TryGetProperty("Instances", out var instances) && instances.ValueKind == JsonValueKind.Array)
                        sliceCount += instances.GetArrayLength();
                }

                detail?.Dispose();
            }
        }

        return new OrthancStudyInfo(orthancId, uid, patientId, date, modalities, seriesDescription, sliceCount);
    }

    private async Task<JsonDocument?> GetJsonAsync(string path, CancellationToken ct)
    {
        try
        {
            using var response = await http.GetAsync(path, ct);
            if (response.StatusCode == HttpStatusCode.NotFound) return null;
            if (response.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden)
                throw new ExternalServiceException("Orthanc rejected the configured credentials.");
            if (!response.IsSuccessStatusCode)
                throw new ExternalServiceException($"Orthanc answered with status {(int)response.StatusCode}.");

            await using var stream = await response.Content.ReadAsStreamAsync(ct);
            return await JsonDocument.ParseAsync(stream, cancellationToken: ct);
        }
        catch (HttpRequestException ex)
        {
            logger.LogWarning(ex, "Orthanc request failed: {Path}", path);
            throw new ExternalServiceException("Orthanc is unreachable.");
        }
        catch (JsonException ex)
        {
            logger.LogWarning(ex, "Orthanc returned invalid JSON: {Path}", path);
            throw new ExternalServiceException("Orthanc returned an unexpected answer.");
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested)
        {
            throw new ExternalServiceException("Orthanc did not answer in time.");     // HttpClient timeout
        }
    }

    private static string? Tag(JsonElement element, string group, string tag) =>
        element.ValueKind == JsonValueKind.Object
        && element.TryGetProperty(group, out var g) && g.ValueKind == JsonValueKind.Object
        && g.TryGetProperty(tag, out var v) && v.ValueKind == JsonValueKind.String
            ? v.GetString() : null;
}