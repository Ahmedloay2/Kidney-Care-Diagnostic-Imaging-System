using System.Text.Json.Serialization;
using NephroCare.Application.DTOs.Patients;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.DTOs.Reports;

public class ReportResponse
{
    public Guid Id { get; set; }
    public ReportType Type { get; set; }
    public ReportStatus Status { get; set; }
    public PersonRef Patient { get; set; } = null!;
    public PersonRef Author { get; set; } = null!;
    public string Impression { get; set; } = string.Empty;
    public ReportStudyRef? Study { get; set; }
    public ReportExaminationRef? Examination { get; set; }
    public DateTime? SignedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    /// <summary>Radiology only, and only when the doctor has accepted the AI result (REP-02).</summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public ReportAiVolumesResponse? AiVolumes { get; set; }
}

public record ReportStudyRef(string StudyUid, DateOnly StudyDate, StudyStatus Status);

public record ReportExaminationRef(int Id, Guid AppointmentId, string Icd10Code, DateTime ExaminedAt);

public class ReportAiVolumesResponse
{
    public string ModelVersion { get; set; } = string.Empty;
    public decimal? LeftKidneyVolumeMl { get; set; }
    public decimal? RightKidneyVolumeMl { get; set; }
    public bool? TumorDetected { get; set; }
    public decimal? TumorVolumeMl { get; set; }
    public DateTime? ReviewedAt { get; set; }
}
