using System.ComponentModel.DataAnnotations;

namespace NephroCare.Application.DTOs.Patients;

public class CreatePatientRequest
{
    [Required, StringLength(14)]
    public string NationalId { get; set; } = string.Empty;

    [Required, StringLength(120)]
    public string FullName { get; set; } = string.Empty;

    [Required, StringLength(20)]
    public string Phone { get; set; } = string.Empty;

    /// <summary>AVF, AVG or CVC.</summary>
    [StringLength(8)]
    public string? VascularAccess { get; set; }

    [StringLength(80)]
    public string? InsuranceProvider { get; set; }
}
