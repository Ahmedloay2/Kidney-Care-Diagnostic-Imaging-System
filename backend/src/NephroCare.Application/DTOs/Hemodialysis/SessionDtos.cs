using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.DTOs.Users;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.DTOs.Hemodialysis;

public class SessionPatientResponse
{
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string InfectionStatus { get; set; } = "unknown";     // unknown | none | HBV | HCV
}

public class SessionNurseResponse
{
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
}

/// <summary>What the receptionist gets: no weights, blood pressure or missed reason.</summary>
public class SessionBriefResponse
{
    public Guid Id { get; set; }
    public Guid PlanId { get; set; }
    public SessionPatientResponse Patient { get; set; } = null!;
    public int StationId { get; set; }
    public string StationCode { get; set; } = string.Empty;
    public DateOnly SessionDate { get; set; }
    public Shift Shift { get; set; }
    public SessionStatus Status { get; set; }
    public bool IsMakeup { get; set; }
    public List<string> Flags { get; set; } = [];
    public string? CancelReason { get; set; }
}

public class SessionResponse : SessionBriefResponse
{
    public SessionNurseResponse? Nurse { get; set; }
    public decimal? PreWeightKg { get; set; }
    public decimal? PostWeightKg { get; set; }
    public short? PreBpSys { get; set; }
    public short? PreBpDia { get; set; }
    public short? PostBpSys { get; set; }
    public short? PostBpDia { get; set; }
    public string? MissedReason { get; set; }
}

public class SessionListQuery : PagingQuery
{
    [FromQuery(Name = "date")] public DateOnly? Date { get; set; }
    [FromQuery(Name = "shift")] public string? Shift { get; set; }
    [FromQuery(Name = "status")] public string? Status { get; set; }
    [FromQuery(Name = "patient")] public Guid? Patient { get; set; }      // patient's user uuid
}

public class DateQuery
{
    [FromQuery(Name = "date")] public DateOnly? Date { get; set; }
}

/// <summary>Only the values that are sent are changed; null or missing means unchanged.</summary>
public class RecordVitalsRequest
{
    [Range(20d, 300d)] public decimal? PreWeightKg { get; set; }
    [Range(20d, 300d)] public decimal? PostWeightKg { get; set; }
    [Range(50, 260)] public int? PreBpSys { get; set; }
    [Range(30, 160)] public int? PreBpDia { get; set; }
    [Range(50, 260)] public int? PostBpSys { get; set; }
    [Range(30, 160)] public int? PostBpDia { get; set; }
}

public class MissedSessionRequest
{
    public string? Reason { get; set; }          // API spec
    public string? MissedReason { get; set; }    // what the frontend sends
}

public class CancelSessionRequest
{
    [Required] public string Reason { get; set; } = string.Empty;
}

public class MoveSessionRequest
{
    [Required] public int? StationId { get; set; }
}

public class DialysisSummaryResponse
{
    public Guid PatientId { get; set; }
    public PlanResponse? ActivePlan { get; set; }
    public int TotalSessions { get; set; }
    public int CompletedSessions { get; set; }
    public int MissedSessions { get; set; }
    public int CancelledSessions { get; set; }
    public int ScheduledSessions { get; set; }
    public decimal? AvgPreWeightKg { get; set; }
    public decimal? AvgPostWeightKg { get; set; }
    public decimal? AvgWeightLossKg { get; set; }
    public List<SessionResponse> Sessions { get; set; } = [];
}