namespace NephroCare.Application.Interfaces;

public interface IClock
{
    /// <summary>Current time in UTC (what we store).</summary>
    DateTime UtcNow { get; }

    /// <summary>Current time in the clinic time zone (Africa/Cairo).</summary>
    DateTime LocalNow { get; }

    /// <summary>"Today" in the clinic time zone.</summary>
    DateOnly LocalToday { get; }

    DateTime ToLocal(DateTime utc);
    DateTime ToUtc(DateTime clinicLocal);
}