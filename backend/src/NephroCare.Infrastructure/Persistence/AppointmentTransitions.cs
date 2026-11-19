using Microsoft.EntityFrameworkCore;
using NephroCare.Application.Interfaces;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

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
}