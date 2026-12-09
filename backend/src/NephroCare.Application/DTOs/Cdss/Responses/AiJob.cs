using System.Text.Json.Serialization;

namespace NephroCare.Application.DTOs.Cdss.Responses;

public class AiJob
{
    [JsonPropertyName("job_id")] public string JobId { get; set; } = "";
    [JsonPropertyName("status")] public string Status { get; set; } = "";
    [JsonPropertyName("stage")] public string? Stage { get; set; }
    [JsonPropertyName("percent")] public int? Percent { get; set; }
    [JsonPropertyName("error")] public string? Error { get; set; }
    [JsonPropertyName("left_kidney_ml")] public decimal? LeftKidneyMl { get; set; }
    [JsonPropertyName("right_kidney_ml")] public decimal? RightKidneyMl { get; set; }
    [JsonPropertyName("tumor_ml")] public decimal? TumorMl { get; set; }
    [JsonPropertyName("mask_path")] public string? MaskPath { get; set; }
}