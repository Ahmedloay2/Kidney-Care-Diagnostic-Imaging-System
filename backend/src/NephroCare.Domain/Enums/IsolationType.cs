using System.Text.Json.Serialization;

namespace NephroCare.Domain.Enums;

public enum IsolationType
{
    None,
    [JsonStringEnumMemberName("HBV")] HBV,
    [JsonStringEnumMemberName("HCV")] HCV
}