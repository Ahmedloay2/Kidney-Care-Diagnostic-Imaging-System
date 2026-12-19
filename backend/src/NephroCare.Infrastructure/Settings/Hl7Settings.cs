namespace NephroCare.Infrastructure.Settings;

/// <summary>HL7 v2.5 over MLLP. Endpoint and host come from the environment (Hl7__ExternalHost, ...).</summary>
public class Hl7Settings
{
    public const string SectionName = "Hl7";

    /// <summary>MSH-3 / MSH-4 we send, and the MSH-5 an inbound message must be addressed to.</summary>
    public string Application { get; set; } = "NEPHROCARE";
    public string Facility { get; set; } = "NEPHROCARE";

    /// <summary>MSH-5 / MSH-6 of outbound messages (the external system).</summary>
    public string ExternalApplication { get; set; } = "HIS";
    public string ExternalFacility { get; set; } = "HOSPITAL";

    /// <summary>Outbound control IDs start with this, so they cannot collide with external ones.</summary>
    public string ControlIdPrefix { get; set; } = "NC-";

    /// <summary>Inbound listener (worker): port and the only host allowed to connect.</summary>
    public int ListenPort { get; set; } = 2575;
    public string AllowedHost { get; set; } = "127.0.0.1";

    /// <summary>External endpoint the outbox sends to.</summary>
    public string ExternalHost { get; set; } = "127.0.0.1";
    public int ExternalPort { get; set; } = 2576;

    public int ConnectTimeoutSeconds { get; set; } = 5;
    public int AckTimeoutSeconds { get; set; } = 10;

    /// <summary>How often the worker looks for pending outbound messages.</summary>
    public int SendIntervalSeconds { get; set; } = 5;
}
