namespace NephroCare.Application.Common;

/// <summary>Flag codes understood by the frontend (describeSessionFlag in nurseApi.js).</summary>
public static class SessionFlags
{
    public const string StationInactive = "station_inactive";
    public const string InfectionMismatch = "infection_mismatch";
    public const string InfectionUnknown = "infection_unknown";
}