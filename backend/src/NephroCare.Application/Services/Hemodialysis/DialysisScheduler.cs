using Microsoft.Extensions.Options;
using NephroCare.Application.Common;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services.Hemodialysis;

public class DialysisScheduler(
    IRepository<DialysisSession> sessions,
    IRepository<Station> stations,
    ISessionPlacementService placement,
    IClinicCalendar calendar,
    IClock clock,
    IOptions<ClinicSettings> options) : IDialysisScheduler
{
    private readonly ClinicSettings _settings = options.Value;

    public async Task<GenerationResult> GenerateAsync(DialysisPlan plan, CancellationToken ct = default)
    {
        var (placements, unplaced) = await SimulateAsync(plan, ct);

        var created = new List<DialysisSession>();
        foreach (var (date, station) in placements)
        {
            var session = NewSession(plan, station, date);
            await sessions.AddAsync(session, ct);
            created.Add(session);
        }
        return new GenerationResult(created, unplaced);
    }

    public async Task<List<DateOnly>> GetUnplacedDatesAsync(DialysisPlan plan, CancellationToken ct = default) =>
        (await SimulateAsync(plan, ct)).Unplaced;

    public async Task<DialysisSession?> TryPlaceAsync(DialysisPlan plan, DateOnly date, CancellationToken ct = default)
    {
        var allStations = await stations.GetAllAsync(cancellationToken: ct);
        var sameSlot = await sessions.GetAllAsync(s => s.Shift == plan.Shift && s.SessionDate == date, cancellationToken: ct);
        var busy = sameSlot.Where(s => SessionRules.IsLive(s.Status)).Select(s => s.StationId).ToHashSet();

        var station = placement.PickStation(allStations, busy, plan.Patient.InfectionStatus, await LastStationAsync(plan, ct));
        if (station is null) return null;

        var session = NewSession(plan, station, date);
        await sessions.AddAsync(session, ct);
        return session;
    }

    public async Task<int> CancelFutureAsync(DialysisPlan plan, string reason, CancellationToken ct = default)
    {
        var today = clock.LocalToday;
        var scheduled = await sessions.GetAllAsync(
            s => s.PlanId == plan.Id && s.Status == SessionStatus.Scheduled && s.SessionDate >= today, cancellationToken: ct);

        var count = 0;
        foreach (var s in scheduled.Where(s => !calendar.HasShiftStarted(s.SessionDate, s.Shift)))
        {
            Cancel(s, reason);
            count++;
        }
        return count;
    }

    public async Task ReplanFutureAsync(DialysisPlan plan, CancellationToken ct = default)
    {
        var today = clock.LocalToday;
        var scheduled = await sessions.GetAllAsync(
            s => s.PlanId == plan.Id && s.Status == SessionStatus.Scheduled && s.SessionDate >= today, cancellationToken: ct);
        var future = scheduled.Where(s => !calendar.HasShiftStarted(s.SessionDate, s.Shift)).ToList();
        if (future.Count == 0) return;

        var allStations = await stations.GetAllAsync(cancellationToken: ct);

        foreach (var s in future)
        {
            var onPattern = placement.IsPatternDay(plan.DayPattern, s.SessionDate)
                            && (plan.EndDate is null || s.SessionDate <= plan.EndDate);
            if (!onPattern) { Cancel(s, "Plan schedule changed"); continue; }
            if (s.Shift == plan.Shift) continue;

            // (plan, date) is unique in any status, so the row is re-shifted instead of cancelled and re-created
            var sameSlot = await sessions.GetAllAsync(x => x.SessionDate == s.SessionDate && x.Shift == plan.Shift, cancellationToken: ct);
            var busy = sameSlot.Where(x => SessionRules.IsLive(x.Status)).Select(x => x.StationId).ToHashSet();
            var target = placement.PickStation(allStations, busy, plan.Patient.InfectionStatus, s.StationId);
            if (target is null) { Cancel(s, "No free station in the new shift"); continue; }

            s.Shift = plan.Shift;
            s.StationId = target.Id;
            s.Station = target;
        }
    }

    // ------------------------------------------------------------------ internals

    // Same rules as HD-03, without writing anything.
    private async Task<(List<(DateOnly Date, Station Station)> Placements, List<DateOnly> Unplaced)> SimulateAsync(
        DialysisPlan plan, CancellationToken ct)
    {
        var placements = new List<(DateOnly Date, Station Station)>();
        var unplaced = new List<DateOnly>();
        if (plan.Status != PlanStatus.Active) return (placements, unplaced);

        var today = clock.LocalToday;
        var from = plan.StartDate > today ? plan.StartDate : today;
        var to = today.AddDays(_settings.SessionHorizonDays - 1);
        if (plan.EndDate is DateOnly end && end < to) to = end;
        if (from > to) return (placements, unplaced);

        // a date is skipped when the plan already has a row for it in any status
        var existing = (await sessions.GetAllAsync(
            s => s.PlanId == plan.Id && s.SessionDate >= from && s.SessionDate <= to, cancellationToken: ct))
            .Select(s => s.SessionDate).ToHashSet();

        // today only counts for a shift that has not started
        var dates = placement.PatternDates(plan.DayPattern, from, to)
            .Where(d => !existing.Contains(d) && !calendar.HasShiftStarted(d, plan.Shift)).ToList();
        if (dates.Count == 0) return (placements, unplaced);

        var allStations = await stations.GetAllAsync(cancellationToken: ct);
        var firstDate = dates[0];
        var lastDate = dates[^1];
        var sameShift = await sessions.GetAllAsync(
            s => s.Shift == plan.Shift && s.SessionDate >= firstDate && s.SessionDate <= lastDate, cancellationToken: ct);
        var occupied = sameShift.Where(s => SessionRules.IsLive(s.Status))
            .GroupBy(s => s.SessionDate)
            .ToDictionary(g => g.Key, g => g.Select(s => s.StationId).ToHashSet());

        var infection = plan.Patient.InfectionStatus;
        var preferred = await LastStationAsync(plan, ct);

        foreach (var date in dates)
        {
            var busy = occupied.TryGetValue(date, out var set) ? set : new HashSet<int>();
            var station = placement.PickStation(allStations, busy, infection, preferred);
            if (station is null) { unplaced.Add(date); continue; }

            placements.Add((date, station));
            preferred = station.Id;
        }
        return (placements, unplaced);
    }

    private async Task<int?> LastStationAsync(DialysisPlan plan, CancellationToken ct)
    {
        var last = await sessions.GetPagedDescendingAsync(s => s.PlanId == plan.Id, s => s.SessionDate, 1, null, ct);
        return last.Count > 0 ? last[0].StationId : null;
    }

    private static DialysisSession NewSession(DialysisPlan plan, Station station, DateOnly date) => new()
    {
        PlanId = plan.Id, Plan = plan, StationId = station.Id, Station = station,
        SessionDate = date, Shift = plan.Shift, Status = SessionStatus.Scheduled
    };

    // one column (missed_reason) holds the reason for missed and for cancelled sessions
    private static void Cancel(DialysisSession s, string reason)
    {
        s.Status = SessionStatus.Cancelled;
        s.MissedReason = reason;
    }
}