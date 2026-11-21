using NephroCare.Domain.Enums;

namespace NephroCare.Application.Interfaces.IServices;

public interface IClinicCalendar
{
    /// <summary>Not a weekly off-day and not a holiday (clinic time zone date).</summary>
    bool IsWorkingDay(DateOnly date);
    bool HasShiftStarted(DateOnly date, Shift shift);

    /// <summary>Start of every slot of that day in UTC, in order. Empty on off-days and holidays.</summary>
    IReadOnlyList<DateTime> GetSlotStartsUtc(DateOnly date);

        /// <summary>Start of the shift on that clinic-local date, in UTC.</summary>
    DateTime GetShiftStartUtc(DateOnly date, Shift shift);
}