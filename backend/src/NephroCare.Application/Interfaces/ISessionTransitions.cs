using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Interfaces;

public enum SessionMoveResult { Done, StatusChanged, StationTaken }

public interface ISessionTransitions
{
    /// <summary>
    /// Changes the status only if it is still one of <paramref name="from"/>. Optionally sets the nurse and a reason
    /// (the missed/cancel reason column). False when someone else changed it first (nothing written).
    /// Runs inside the caller's transaction and refreshes the entity on success.
    /// </summary>
    Task<bool> TryTransitionAsync(DialysisSession session, SessionStatus[] from, SessionStatus to,
        int? nurseId = null, string? reason = null, CancellationToken cancellationToken = default);

    /// <summary>Moves a still-scheduled session to another station (the unique index decides if it is free).</summary>
    Task<SessionMoveResult> TryMoveAsync(DialysisSession session, int stationId, CancellationToken cancellationToken = default);
}