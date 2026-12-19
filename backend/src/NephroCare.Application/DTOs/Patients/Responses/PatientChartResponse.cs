using System.Text.Json.Serialization;

namespace NephroCare.Application.DTOs.Patients;

/// <summary>
/// One-page chart. Sections the caller's role may not see are left out of the JSON:
/// doctor all; nurse header, dialysis, prescriptions; receptionist appointments, studies, invoices;
/// patient their own appointments, signed reports, reported studies, invoices, dialysis, prescriptions.
/// </summary>
public class PatientChartResponse
{
    public PatientResponse Patient { get; set; } = null!;

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public AutoStopBanner? AutoStopBanner { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public PatientDialysisPlanItem? ActivePlan { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public List<PatientDialysisSessionItem>? DialysisSessions { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public List<PatientPrescriptionItem>? Prescriptions { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public List<PatientAppointmentItem>? Appointments { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public List<PatientStudyItem>? Studies { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public List<PatientReportItem>? Reports { get; set; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public List<PatientInvoiceItem>? Invoices { get; set; }
}

public class AutoStopBanner
{
    public bool Triggered { get; set; } = true;
    public Guid PlanId { get; set; }
    public string Message { get; set; } = string.Empty;
    public DateTime StoppedAt { get; set; }
}
