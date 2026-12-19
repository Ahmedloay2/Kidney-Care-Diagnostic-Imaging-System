using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.DTOs.Users;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.DTOs.Hemodialysis;

public class CreatePlanRequest
{
    [Required] public Guid? PatientId { get; set; }
    [Required] public string DayPattern { get; set; } = string.Empty;    // SMW | STT
    [Required] public string Shift { get; set; } = string.Empty;         // morning | afternoon | evening
    [Required, Range(60, 360)] public int? DurationMin { get; set; }
    [Required, Range(0, 6000)] public int? TargetUfMl { get; set; }
    [Required, Range(20d, 300d)] public decimal? DryWeightKg { get; set; }
    [Required] public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
}

public class PatchPlanRequest
{
    public string? DayPattern { get; set; }
    public string? Shift { get; set; }
    [Range(60, 360)] public int? DurationMin { get; set; }
    [Range(0, 6000)] public int? TargetUfMl { get; set; }
    [Range(20d, 300d)] public decimal? DryWeightKg { get; set; }

    // "end_date": null clears it, a missing key leaves it unchanged
    private DateOnly? _endDate;
    public DateOnly? EndDate { get => _endDate; set { _endDate = value; EndDateSet = true; } }
    [JsonIgnore] public bool EndDateSet { get; private set; }
}

public class MakeupSessionRequest
{
    [Required] public DateOnly? SessionDate { get; set; }
}

public class PlanListQuery : PagingQuery
{
    [FromQuery(Name = "patient")] public Guid? Patient { get; set; }
    [FromQuery(Name = "status")] public string? Status { get; set; }
}

public class PlanResponse
{
    public Guid Id { get; set; }
    public Guid PatientId { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public string DoctorName { get; set; } = string.Empty;
    public string DayPattern { get; set; } = string.Empty;
    public Shift Shift { get; set; }
    public int DurationMin { get; set; }
    public int TargetUfMl { get; set; }
    public decimal DryWeightKg { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public PlanStatus Status { get; set; }
    public bool AutoStopped { get; set; }
    public string? AutoStopReason { get; set; }
}

public class PlanDetailResponse
{
    public PlanResponse Plan { get; set; } = null!;
    public List<SessionResponse> Sessions { get; set; } = [];
    public List<DateOnly> UnplacedDates { get; set; } = [];
}

public class PlanCreatedResponse
{
    public PlanResponse Plan { get; set; } = null!;
    public List<SessionResponse> CreatedSessions { get; set; } = [];
    public List<DateOnly> UnplacedDates { get; set; } = [];
}

public class GenerateSessionsResponse
{
    public List<DateOnly> Created { get; set; } = [];
    public List<DateOnly> Unplaced { get; set; } = [];
}