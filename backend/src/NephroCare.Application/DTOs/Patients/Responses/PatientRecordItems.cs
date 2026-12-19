using NephroCare.Domain.Enums;

namespace NephroCare.Application.DTOs.Patients;

// Read-only views of other modules' rows, used by the patient chart and the /me portal.

public record PersonRef(Guid UserId, string FullName);

public class PatientAppointmentItem
{
    public Guid Id { get; set; }
    public PersonRef? Doctor { get; set; }
    public AppointmentType Type { get; set; }
    public DateTime ScheduledAt { get; set; }
    public AppointmentStatus Status { get; set; }
}

public class PatientPrescriptionItem
{
    public int Id { get; set; }
    public PersonRef? Doctor { get; set; }
    public int? ExaminationId { get; set; }
    public string DrugName { get; set; } = string.Empty;
    public string Dose { get; set; } = string.Empty;
    public string Frequency { get; set; } = string.Empty;
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
}

public class PatientStudyItem
{
    public string StudyUid { get; set; } = string.Empty;
    public Guid? AppointmentId { get; set; }
    public DateOnly StudyDate { get; set; }
    public StudyStatus Status { get; set; }
}

public class PatientReportItem
{
    public Guid Id { get; set; }
    public ReportType Type { get; set; }
    public ReportStatus Status { get; set; }
    public PersonRef? Author { get; set; }
    public string Impression { get; set; } = string.Empty;
    public string? StudyUid { get; set; }
    public int? ExaminationId { get; set; }
    public DateTime? SignedAt { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class PatientInvoiceItem
{
    public string InvoiceNumber { get; set; } = string.Empty;
    public DateTime IssuedAt { get; set; }
    public InvoiceStatus Status { get; set; }
    public decimal TotalEgp { get; set; }
    public PaymentMethod? PaymentMethod { get; set; }
    public DateTime? PaidAt { get; set; }
}

public class PatientDialysisPlanItem
{
    public Guid Id { get; set; }
    public string DayPattern { get; set; } = string.Empty;          // SMW | STT
    public Shift Shift { get; set; }
    public short DurationMin { get; set; }
    public int TargetUfMl { get; set; }
    public decimal DryWeightKg { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public PlanStatus Status { get; set; }
}

public class PatientDialysisSessionItem
{
    public Guid Id { get; set; }
    public Guid PlanId { get; set; }
    public DateOnly SessionDate { get; set; }
    public Shift Shift { get; set; }
    public SessionStatus Status { get; set; }
    public string? StationCode { get; set; }
    public decimal? PreWeightKg { get; set; }
    public decimal? PostWeightKg { get; set; }
    public short? PreBpSys { get; set; }
    public short? PreBpDia { get; set; }
    public short? PostBpSys { get; set; }
    public short? PostBpDia { get; set; }
}

/// <summary>/me/dialysis: the active plan (if any) plus a page of sessions.</summary>
public class PatientDialysisPage
{
    public PatientDialysisPlanItem? ActivePlan { get; set; }
    public List<PatientDialysisSessionItem> Items { get; set; } = [];
    public int Total { get; set; }
}
