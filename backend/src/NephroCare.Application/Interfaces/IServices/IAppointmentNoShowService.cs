namespace NephroCare.Application.Interfaces.IServices;

public interface IAppointmentNoShowService
{
    /// <summary>Ids of booked consultations that were scheduled before today (clinic time).</summary>
    Task<List<int>> FindOverdueIdsAsync(CancellationToken ct = default);

    /// <summary>System no-show for one appointment. False when it is no longer eligible (nothing written).</summary>
    Task<bool> MarkNoShowAsync(int appointmentId, CancellationToken ct = default);
}