using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Interfaces;

public interface IAppointmentTransitions
{
    /// <summary>
    /// Moves the appointment to <paramref name="to"/> only if its status in the database is still one of
    /// <paramref name="from"/>. Returns false when someone else changed it first (nothing is written).
    /// Runs inside the caller's transaction and refreshes the entity on success.
    /// </summary>
    Task<bool> TryTransitionAsync(Appointment appointment, AppointmentStatus[] from, AppointmentStatus to,
        CancellationToken cancellationToken = default);
}