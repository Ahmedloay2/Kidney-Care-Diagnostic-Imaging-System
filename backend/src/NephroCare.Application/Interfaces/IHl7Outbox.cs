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

public interface IHl7Outbox
{
    /// <summary>Adds the pending row only. It is saved with the caller's SaveChanges.</summary>
    Task EnqueueAsync(AppointmentHl7Event message, CancellationToken cancellationToken = default);
}