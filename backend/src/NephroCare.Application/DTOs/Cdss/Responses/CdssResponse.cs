namespace NephroCare.Application.DTOs.Cdss.Responses;

public class CdssResponse
{
    public string Status { get; set; } = "";
    public string ModelVersion { get; set; } = "";
    public string? Error { get; set; }
    public DateTime StartedAt { get; set; }
    public DateTime? FinishedAt { get; set; }
    public decimal? LeftKidneyVolumeMl { get; set; }
    public decimal? RightKidneyVolumeMl { get; set; }
    public bool? TumorDetected { get; set; }
    public decimal? TumorVolumeMl { get; set; }
    public string ReviewStatus { get; set; } = "";
    public DateTime? ReviewedAt { get; set; }
    public string? Stage { get; set; }
    public int Percent { get; set; }
}