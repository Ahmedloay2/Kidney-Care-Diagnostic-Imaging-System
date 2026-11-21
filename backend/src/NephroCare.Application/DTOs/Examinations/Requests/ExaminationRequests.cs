using System.ComponentModel.DataAnnotations;

namespace NephroCare.Application.DTOs.Examinations;

public class CreateExaminationRequest
{
    [Required] public string Findings { get; set; } = string.Empty;
    [Required, StringLength(8)] public string Icd10Code { get; set; } = string.Empty;
}

public class PatchExaminationRequest
{
    public string? Findings { get; set; }
    [StringLength(8)] public string? Icd10Code { get; set; }
}