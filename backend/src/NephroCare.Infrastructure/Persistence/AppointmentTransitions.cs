using Microsoft.EntityFrameworkCore;
using NephroCare.Application.Interfaces;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;
using Npgsql;

namespace NephroCare.Infrastructure.Persistence;

public class AppointmentTransitions(AppDbContext context) : IAppointmentTransitions
{
    public async Task<bool> TryTransitionAsync(Appointment appointment, AppointmentStatus[] from, AppointmentStatus to,
        CancellationToken cancellationToken = default)
    {
        var fromNames = from.Select(s => s.ToString()).ToArray();      // status is stored as text ("Booked", "CheckedIn", ...)
        var toName = to.ToString();
        var now = DateTime.UtcNow;                                     // raw SQL bypasses the UpdatedAt stamping
        var id = appointment.Id;

        var rows = await context.Database.ExecuteSqlInterpolatedAsync(
            $"UPDATE appointment SET status = {toName}, updated_at = {now} WHERE id = {id} AND status = ANY({fromNames})",
            cancellationToken);

        if (rows == 0) return false;

        await context.Entry(appointment).ReloadAsync(cancellationToken);   // keep the tracked entity in sync
        return true;
    }

    public async Task<RescheduleResult> TryRescheduleAsync(Appointment appointment, DateTime newScheduledAtUtc,
        CancellationToken cancellationToken = default)
    {
        var booked = AppointmentStatus.Booked.ToString();
        var now = DateTime.UtcNow;                                     // raw SQL bypasses the UpdatedAt stamping
        var id = appointment.Id;

        int rows;
        try
        {
            rows = await context.Database.ExecuteSqlInterpolatedAsync(
                $"UPDATE appointment SET scheduled_at = {newScheduledAtUtc}, updated_at = {now} WHERE id = {id} AND status = {booked}",
                cancellationToken);
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return RescheduleResult.SlotTaken;                         // lost a race for the same doctor and time
        }

        if (rows == 0) return RescheduleResult.StatusChanged;

        await context.Entry(appointment).ReloadAsync(cancellationToken);
        return RescheduleResult.Done;
    }
}