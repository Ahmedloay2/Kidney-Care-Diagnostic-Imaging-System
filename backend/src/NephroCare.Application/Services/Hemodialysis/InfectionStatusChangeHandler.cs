using Microsoft.EntityFrameworkCore;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services.Hemodialysis;

/// <summary>
/// Called by Patients inside its transaction when a doctor changes the infection status. Future scheduled sessions
/// whose station no longer fits are moved to a matching free station, the rest stay put and show as flagged.
/// Nothing is saved here: Patients saves.
/// </summary>
public class InfectionStatusChangeHandler(
    IRepository<DialysisSession> sessions,
    IRepository<Station> stations,
    ISessionPlacementService placement,
    IClinicCalendar calendar,
    IClock clock,
    ICurrentActor actor,
    IAuditService audit) : IInfectionStatusChangeHandler
{
    public async Task<InfectionStatusChangeResult> HandleAsync(int patientId, InfectionStatus newStatus, CancellationToken ct = default)
    {
        var today = clock.LocalToday;
        var scheduled = await sessions.GetAllAsync(
            s => s.Plan.PatientId == patientId && s.Status == SessionStatus.Scheduled && s.SessionDate >= today,
            q => q.Include(s => s.Station), ct);

        var future = scheduled.Where(s => !calendar.HasShiftStarted(s.SessionDate, s.Shift))
                              .OrderBy(s => s.SessionDate).ToList();
        if (future.Count == 0) return InfectionStatusChangeResult.None;

        var allStations = await stations.GetAllAsync(cancellationToken: ct);
        var actorId = await actor.GetUserIdAsync(ct);
        var moved = new List<Guid>();
        var flagged = new List<Guid>();

        foreach (var s in future)
        {
            if (placement.GetFlags(s.Station, newStatus).Count == 0) continue;     // current station still fits

            var sameSlot = await sessions.GetAllAsync(x => x.SessionDate == s.SessionDate && x.Shift == s.Shift, cancellationToken: ct);
            var busy = sameSlot.Where(x => SessionRules.IsLive(x.Status)).Select(x => x.StationId).ToHashSet();
            var target = placement.PickStation(allStations, busy, newStatus, null);

            if (target is null)
            {
                flagged.Add(s.Guid);                                               // flags are computed live, nothing to store
                await audit.LogAsync(actorId, "session_flagged", "dialysis_session", s.Id,
                    new { station = s.Station.Code, new_status = newStatus.ToString() }, ct);
                continue;
            }

            var from = s.Station.Code;
            s.StationId = target.Id;
            s.Station = target;
            moved.Add(s.Guid);
            await audit.LogAsync(actorId, "session_auto_move", "dialysis_session", s.Id,
                new { from, to = target.Code, new_status = newStatus.ToString() }, ct);
        }

        return new InfectionStatusChangeResult(moved, flagged);
    }
}