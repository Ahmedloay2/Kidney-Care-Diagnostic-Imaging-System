using NephroCare.Application.Common;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services.Hemodialysis;

public class SessionPlacementService : ISessionPlacementService
{
    private static readonly DayOfWeek[] Smw = [DayOfWeek.Saturday, DayOfWeek.Monday, DayOfWeek.Wednesday];
    private static readonly DayOfWeek[] Stt = [DayOfWeek.Sunday, DayOfWeek.Tuesday, DayOfWeek.Thursday];

    public bool IsolationMatches(InfectionStatus patient, IsolationType station) => patient switch
    {
        InfectionStatus.HBV => station == IsolationType.HBV,
        InfectionStatus.HCV => station == IsolationType.HCV,
        InfectionStatus.None => station == IsolationType.None,
        _ => false                                            // unknown: no station is safe
    };

    public IReadOnlyList<string> GetFlags(Station station, InfectionStatus patient)
    {
        var flags = new List<string>();
        if (station.Status == StationStatus.Maintenance) flags.Add(SessionFlags.StationInactive);
        if (patient == InfectionStatus.Unknown) flags.Add(SessionFlags.InfectionUnknown);
        else if (!IsolationMatches(patient, station.Isolation)) flags.Add(SessionFlags.InfectionMismatch);
        return flags;
    }

    public Station? PickStation(IEnumerable<Station> stations, ISet<int> occupiedStationIds,
        InfectionStatus patient, int? preferredStationId)
    {
        var candidates = stations
            .Where(s => s.Status == StationStatus.Available
                        && !occupiedStationIds.Contains(s.Id)
                        && IsolationMatches(patient, s.Isolation))
            .ToList();
        if (candidates.Count == 0) return null;

        if (preferredStationId is int preferred)
        {
            var previous = candidates.FirstOrDefault(s => s.Id == preferred);
            if (previous is not null) return previous;
        }

        return candidates.OrderBy(s => s.Code, StringComparer.Ordinal).First();
    }

    public bool IsPatternDay(DayPattern pattern, DateOnly date) =>
        (pattern == DayPattern.SMW ? Smw : Stt).Contains(date.DayOfWeek);

    public IReadOnlyList<DateOnly> PatternDates(DayPattern pattern, DateOnly from, DateOnly to)
    {
        var dates = new List<DateOnly>();
        for (var d = from; d <= to; d = d.AddDays(1))
            if (IsPatternDay(pattern, d)) dates.Add(d);
        return dates;
    }
}