using System.ComponentModel.DataAnnotations;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.DTOs.Hemodialysis;

public class CreateStationRequest
{
    [Required, StringLength(10)] public string Code { get; set; } = string.Empty;
    [Required, StringLength(40)] public string MachineSerial { get; set; } = string.Empty;
    public string? Isolation { get; set; }       // none | HBV | HCV (default none)
    public string? Status { get; set; }          // available | maintenance (default available)
}

public class PatchStationRequest
{
    [StringLength(10)] public string? Code { get; set; }
    [StringLength(40)] public string? MachineSerial { get; set; }
    public string? Isolation { get; set; }
    public string? Status { get; set; }
}

public class StationResponse
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string MachineSerial { get; set; } = string.Empty;
    public string Isolation { get; set; } = "none";
    public StationStatus Status { get; set; }
}

public class StationImpactItem
{
    public Guid SessionId { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public DateOnly SessionDate { get; set; }
    public Shift Shift { get; set; }
    public string? StationCode { get; set; }      // the new station (moved items)
    public string? Reason { get; set; }           // why it could not be moved (flagged items)
}

/// <summary>PATCH result: the station fields plus the sessions moved or flagged by the change.</summary>
public class StationPatchResponse : StationResponse
{
    public List<StationImpactItem> MovedSessions { get; set; } = [];
    public List<StationImpactItem> FlaggedSessions { get; set; } = [];
}