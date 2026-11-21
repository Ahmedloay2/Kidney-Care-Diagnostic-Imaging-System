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
}