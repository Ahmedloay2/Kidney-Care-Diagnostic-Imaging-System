using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.DTOs.Users;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.DTOs.Hl7;

/// <summary>Filters for the HL7 monitor. Every filter is optional.</summary>
public class Hl7MessageListQuery : PagingQuery
{
    /// <summary>"ADT^A04" for an exact type, or "ORU" / "SIU" for every trigger of that type.</summary>
    [FromQuery(Name = "type")] public string? Type { get; set; }
    /// <summary>inbound or outbound.</summary>
    [FromQuery(Name = "direction")] public string? Direction { get; set; }
    /// <summary>pending, received, processed or error.</summary>
    [FromQuery(Name = "status")] public string? Status { get; set; }
    /// <summary>Day the message was stored, in the clinic time zone.</summary>
    [FromQuery(Name = "date")] public DateOnly? Date { get; set; }
}

public record Hl7PatientRef(Guid Id, string FullName);

public class Hl7MessageResponse
{
    public long Id { get; set; }
    public string MessageControlId { get; set; } = string.Empty;
    public string MessageType { get; set; } = string.Empty;
    public Hl7Direction Direction { get; set; }
    public Hl7ProcessingStatus ProcessingStatus { get; set; }
    /// <summary>AA, AE or AR as written in MSA-1; null while no ACK exists.</summary>
    public string? AckCode { get; set; }
    public string? ErrorDetail { get; set; }
    public Hl7PatientRef? Patient { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class Hl7MessageDetailResponse : Hl7MessageResponse
{
    public string RawPayload { get; set; } = string.Empty;
}
