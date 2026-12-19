using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.DTOs.Users;

namespace NephroCare.Application.DTOs.Reports;

public class CreateReportRequest
{
    /// <summary>examination, radiology or dialysis_summary.</summary>
    [Required, StringLength(20)]
    public string Type { get; set; } = string.Empty;

    [Required]
    public Guid? PatientId { get; set; }

    /// <summary>Required for type examination only.</summary>
    public int? ExaminationId { get; set; }

    /// <summary>Required for type radiology only (DICOM study UID).</summary>
    [StringLength(64)]
    public string? StudyUid { get; set; }

    /// <summary>Required for type dialysis_summary only.</summary>
    public DateOnly? DateFrom { get; set; }

    /// <summary>Required for type dialysis_summary only.</summary>
    public DateOnly? DateTo { get; set; }

    [StringLength(20000)]
    public string? Impression { get; set; }
}

public class PatchReportRequest
{
    [Required, StringLength(20000)]
    public string? Impression { get; set; }
}

public class ReportListQuery : PagingQuery
{
    [FromQuery(Name = "patient")] public Guid? Patient { get; set; }
    [FromQuery(Name = "type")] public string? Type { get; set; }
    [FromQuery(Name = "status")] public string? Status { get; set; }
}
