using System.Text.Json.Serialization;

namespace NephroCare.Domain.Enums;

/// <summary>SMW = Sat, Mon, Wed. STT = Sun, Tue, Thu.</summary>
public enum DayPattern
{
    [JsonStringEnumMemberName("SMW")] SMW,
    [JsonStringEnumMemberName("STT")] STT
}