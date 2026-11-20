using System.ComponentModel.DataAnnotations;
using System.Text.Json;

namespace NephroCare.Application.DTOs.Patients;

public class PatchPatientRequest
{
    [StringLength(120)]
    public string? FullName { get; set; }

    [StringLength(20)]
    public string? Phone { get; set; }

    [StringLength(80)]
    public string? InsuranceProvider { get; set; }

    /// <summary>Doctor only. AVF, AVG or CVC.</summary>
    [StringLength(8)]
    public string? VascularAccess { get; set; }

    /// <summary>Doctor only. unknown, none, HBV or HCV.</summary>
    [StringLength(8)]
    public string? InfectionStatus { get; set; }

    // Immutable fields. Accepted by the binder only so the service can reject them with 422.
    public JsonElement? NationalId { get; set; }
    public JsonElement? DateOfBirth { get; set; }
    public JsonElement? Gender { get; set; }
}
