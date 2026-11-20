namespace NephroCare.Application.DTOs.Patients;

public class PatientResponse
{
    public Guid UserId { get; set; }
    public string NationalId { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public DateOnly DateOfBirth { get; set; }
    public string Gender { get; set; } = string.Empty;              // male | female
    public string? VascularAccess { get; set; }                     // AVF | AVG | CVC
    public string InfectionStatus { get; set; } = string.Empty;     // unknown | none | HBV | HCV
    public string? InsuranceProvider { get; set; }
    public bool IsActive { get; set; }
}

/// <summary>PATCH result: the patient plus any dialysis sessions moved or flagged by an infection status change.</summary>
public class PatchPatientResponse : PatientResponse
{
    public List<Guid> MovedSessions { get; set; } = [];
    public List<Guid> FlaggedSessions { get; set; } = [];
}

public class PatientStatusResponse
{
    public Guid Id { get; set; }
    public bool IsActive { get; set; }
}
