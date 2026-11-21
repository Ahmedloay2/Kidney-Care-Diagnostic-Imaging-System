using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Interfaces.IServices;

public interface ISessionPlacementService
{
    /// <summary>HBV and HCV only on the same type; "none" only on non-isolation stations; unknown matches nothing.</summary>
    bool IsolationMatches(InfectionStatus patient, IsolationType station);

    /// <summary>Flags for a session on this station (empty = fine).</summary>
    IReadOnlyList<string> GetFlags(Station station, InfectionStatus patient);

    /// <summary>
    /// Picks a free matching station: not in maintenance, not in <paramref name="occupiedStationIds"/>
    /// (live sessions that date and shift), isolation matches. The preferred (previous) station wins, else lowest code.
    /// </summary>
    Station? PickStation(IEnumerable<Station> stations, ISet<int> occupiedStationIds,
        InfectionStatus patient, int? preferredStationId);

    bool IsPatternDay(DayPattern pattern, DateOnly date);

    /// <summary>Every pattern day from..to, both included.</summary>
    IReadOnlyList<DateOnly> PatternDates(DayPattern pattern, DateOnly from, DateOnly to);
}