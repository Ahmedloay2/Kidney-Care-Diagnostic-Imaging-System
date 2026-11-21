using System.ComponentModel.DataAnnotations;

namespace NephroCare.Application.DTOs.Prescriptions;

public class CreatePrescriptionRequest
{
    [Required, StringLength(120)] public string DrugName { get; set; } = string.Empty;
    [Required, StringLength(40)] public string Dose { get; set; } = string.Empty;
    [Required, StringLength(40)] public string Frequency { get; set; } = string.Empty;
    [Required] public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
}

public class PatchPrescriptionRequest
{
    [StringLength(120)] public string? DrugName { get; set; }
    [StringLength(40)] public string? Dose { get; set; }
    [StringLength(40)] public string? Frequency { get; set; }
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
}