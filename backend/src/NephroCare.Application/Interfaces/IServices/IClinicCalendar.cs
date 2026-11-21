namespace NephroCare.Application.Interfaces.IServices;

public interface IClinicCalendar
{
    /// <summary>Not a weekly off-day and not a holiday (clinic time zone date).</summary>
    bool IsWorkingDay(DateOnly date);

    /// <summary>Start of every slot of that day in UTC, in order. Empty on off-days and holidays.</summary>
    IReadOnlyList<DateTime> GetSlotStartsUtc(DateOnly date);
}