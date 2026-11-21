using NephroCare.Domain.Enums;

namespace NephroCare.Application.Common;

public class ClinicSettings
{
    public const string SectionName = "Clinic";

    public string TimeZoneId { get; set; } = "Africa/Cairo";
    public int SlotMinutes { get; set; } = 30;
    public TimeOnly WorkDayStart { get; set; } = new(9, 0);
    public TimeOnly WorkDayEnd { get; set; } = new(17, 0);
    public List<DayOfWeek> OffDays { get; set; } = [DayOfWeek.Friday];
    public List<DateOnly> Holidays { get; set; } = [];

        /// <summary>Clinic-local start time of each dialysis shift.</summary>
    public Dictionary<Shift, TimeOnly> ShiftStarts { get; set; } = new()
    {
        [Shift.Morning] = new(7, 0),
        [Shift.Afternoon] = new(12, 0),
        [Shift.Evening] = new(17, 0)
    };

    public int MaxConsecutiveMissed { get; set; } = 3;     // auto-stop a plan after this many missed sessions in a row
    public int SessionHorizonDays { get; set; } = 14;      // how far ahead sessions are generated
}