using NephroCare.Domain.Enums;

namespace NephroCare.Application.Mappers.Mappings;

/// <summary>Wire names for hemodialysis: SMW/STT and none/HBV/HCV (same approach as PatientMapper).</summary>
public static class DialysisNames
{
    public static string ToApiName(this IsolationType t) => t == IsolationType.None ? "none" : t.ToString();
    public static string ToApiName(this DayPattern p) => p.ToString();

    public static bool TryParseIsolation(string? v, out IsolationType r) => TryParse(v, out r);
    public static bool TryParseDayPattern(string? v, out DayPattern r) => TryParse(v, out r);
    public static bool TryParseShift(string? v, out Shift r) => TryParse(v, out r);
    public static bool TryParseStationStatus(string? v, out StationStatus r) => TryParse(v, out r);
    public static bool TryParsePlanStatus(string? v, out PlanStatus r) => TryParse(v, out r);
    public static bool TryParseSessionStatus(string? v, out SessionStatus r) => TryParse(v, out r);

    // "in_progress", "InProgress" and "inprogress" all work; numbers do not
    private static bool TryParse<T>(string? value, out T result) where T : struct, Enum
    {
        result = default;
        var key = value?.Trim().Replace("_", "");
        if (string.IsNullOrEmpty(key)) return false;
        foreach (var v in Enum.GetValues<T>())
            if (string.Equals(v.ToString(), key, StringComparison.OrdinalIgnoreCase)) { result = v; return true; }
        return false;
    }
}