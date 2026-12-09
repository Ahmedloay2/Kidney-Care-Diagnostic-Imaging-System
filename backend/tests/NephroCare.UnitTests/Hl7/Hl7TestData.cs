using NephroCare.Infrastructure.Services.Hl7;

namespace NephroCare.UnitTests.Hl7;

internal static class Hl7TestData
{
    public static readonly DateOnly Today = new(2026, 12, 9);
    public static readonly DateTime Now = new(2026, 12, 9, 10, 30, 0, DateTimeKind.Utc);

    /// <summary>Male, born 1990-01-01, governorate 01.</summary>
    public const string MaleNationalId = "29001010112335";

    public static readonly Hl7Parties Outbound = new("NEPHROCARE", "NEPHROCARE", "HIS", "HOSPITAL");

    public static readonly Hl7PatientData Patient =
        new(MaleNationalId, "Mahmoud Ali Hassan", new DateOnly(1990, 1, 1), "male", "+201012345678");

    /// <summary>A valid ADT^A04 that the mapper accepts; segments can be swapped out per test.</summary>
    public static string Adt(
        string pid3 = MaleNationalId + "^^^^NI",
        string pid5 = "Hassan^Mahmoud^Ali",
        string pid7 = "19900101",
        string pid8 = "M",
        string pid13 = "01012345678",
        string? in1 = "IN1|1|PLAN1||Misr Insurance",
        string version = "2.5") =>
        string.Join('\r', new[]
        {
            $"MSH|^~\\&|HIS|HOSPITAL|NEPHROCARE|NEPHROCARE|20261209103000||ADT^A04^ADT_A01|MSG0001|P|{version}",
            "EVN|A04|20261209103000",
            $"PID|1||{pid3}||{pid5}||{pid7}|{pid8}|||||{pid13}",
            "PV1|1|O",
            in1,
        }.Where(s => s is not null)) + "\r";

    /// <summary>The segment with the given name, split into fields (index n = field n; MSH is shifted by one).</summary>
    public static string[] Segment(string message, string name, int occurrence = 0) =>
        message.Split('\r', StringSplitOptions.RemoveEmptyEntries)
            .Where(s => s.StartsWith(name + "|", StringComparison.Ordinal))
            .ElementAt(occurrence)
            .Split('|');

    public static int Count(string message, string name) =>
        message.Split('\r', StringSplitOptions.RemoveEmptyEntries).Count(s => s.StartsWith(name + "|", StringComparison.Ordinal));
}
