namespace NephroCare.Application.Interfaces;

/// <summary>Plain data for an outbound appointment message (SIU). No dependency on Appointment.</summary>
public record AppointmentHl7Event(
    string MessageType,            // "SIU^S12" | "SIU^S13" | "SIU^S15"
    Guid AppointmentGuid,
    int PatientId,
    int DoctorId,
    string AppointmentType,
    string Status,
    DateTime ScheduledAtUtc);

/// <summary>Accepted AI volumes in ml, sent as numeric OBX rows.</summary>
public record ReportAiVolumes(
    decimal? LeftKidneyMl,
    decimal? RightKidneyMl,
    decimal? TumorMl,
    bool? TumorDetected);

/// <summary>Plain data for an outbound signed-report message (ORU^R01). No dependency on MedicalReport.</summary>
public record ReportHl7Event(
    Guid ReportGuid,               // OBR report id
    int PatientId,
    string ReportType,             // examination | radiology | dialysis_summary
    DateTime SignedAtUtc,          // OBR observation time; result status is always F
    string Impression,             // OBX text
    ReportAiVolumes? AcceptedAiVolumes)
{
    public string MessageType => "ORU^R01";
}

public interface IHl7Outbox
{
    /// <summary>Adds the pending row only. It is saved with the caller's SaveChanges.</summary>
    Task EnqueueAsync(AppointmentHl7Event message, CancellationToken cancellationToken = default);

    /// <summary>Adds the pending ORU row only. It is saved with the caller's SaveChanges.</summary>
    Task EnqueueAsync(ReportHl7Event message, CancellationToken cancellationToken = default);
}