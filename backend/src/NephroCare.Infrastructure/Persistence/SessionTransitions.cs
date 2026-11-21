using Microsoft.EntityFrameworkCore;
using NephroCare.Application.Interfaces;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;
using Npgsql;

namespace NephroCare.Infrastructure.Persistence;

public class SessionTransitions(AppDbContext context) : ISessionTransitions
{
    public async Task<bool> TryTransitionAsync(DialysisSession session, SessionStatus[] from, SessionStatus to,
        int? nurseId = null, string? reason = null, CancellationToken cancellationToken = default)
    {
        var fromNames = from.Select(s => s.ToString()).ToArray();      // status is stored as text ("Scheduled", "InProgress", ...)
        var toName = to.ToString();
        var now = DateTime.UtcNow;                                     // raw SQL bypasses the UpdatedAt stamping
        var id = session.Id;

        var rows = await context.Database.ExecuteSqlInterpolatedAsync(
            $@"UPDATE dialysis_session
               SET status = {toName}, nurse_id = COALESCE({nurseId}, nurse_id),
                   missed_reason = COALESCE({reason}, missed_reason), updated_at = {now}
               WHERE id = {id} AND status = ANY({fromNames})",
            cancellationToken);

        if (rows == 0) return false;

        await context.Entry(session).ReloadAsync(cancellationToken);
        return true;
    }

    public async Task<SessionMoveResult> TryMoveAsync(DialysisSession session, int stationId,
        CancellationToken cancellationToken = default)
    {
        var scheduled = SessionStatus.Scheduled.ToString();
        var now = DateTime.UtcNow;
        var id = session.Id;

        int rows;
        try
        {
            rows = await context.Database.ExecuteSqlInterpolatedAsync(
                $"UPDATE dialysis_session SET station_id = {stationId}, updated_at = {now} WHERE id = {id} AND status = {scheduled}",
                cancellationToken);
        }
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return SessionMoveResult.StationTaken;                     // someone took that station for the same date and shift
        }

        if (rows == 0) return SessionMoveResult.StatusChanged;

        await context.Entry(session).ReloadAsync(cancellationToken);
        return SessionMoveResult.Done;
    }
}