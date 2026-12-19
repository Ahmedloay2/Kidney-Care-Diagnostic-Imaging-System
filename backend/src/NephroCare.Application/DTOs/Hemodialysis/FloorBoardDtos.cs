using NephroCare.Domain.Enums;

namespace NephroCare.Application.DTOs.Hemodialysis;

public class FloorBoardResponse
{
    public DateOnly Date { get; set; }
    public List<FloorShiftResponse> Shifts { get; set; } = [];
}

public class FloorShiftResponse
{
    public Shift Shift { get; set; }
    public List<FloorStationResponse> Stations { get; set; } = [];
}

public class FloorStationResponse
{
    public int StationId { get; set; }
    public string Code { get; set; } = string.Empty;
    public string MachineSerial { get; set; } = string.Empty;
    public string Isolation { get; set; } = "none";
    public StationStatus StationStatus { get; set; }
    public FloorSessionResponse? Session { get; set; }
}

public class FloorSessionResponse
{
    public Guid Id { get; set; }
    public Guid PlanId { get; set; }
    public SessionPatientResponse Patient { get; set; } = null!;
    public SessionStatus Status { get; set; }
    public bool IsMakeup { get; set; }
    public List<string> Flags { get; set; } = [];
}