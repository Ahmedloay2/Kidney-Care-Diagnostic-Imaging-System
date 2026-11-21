using Microsoft.Extensions.Options;
using NephroCare.Application.Common;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services.Appointments;

public class ClinicCalendar(IOptions<ClinicSettings> options, IClock clock) : IClinicCalendar
{
    private readonly ClinicSettings _s = options.Value;

    public bool IsWorkingDay(DateOnly date) =>
        !_s.OffDays.Contains(date.DayOfWeek) && !_s.Holidays.Contains(date);

    public IReadOnlyList<DateTime> GetSlotStartsUtc(DateOnly date)
    {
        if (!IsWorkingDay(date)) return [];

        var slots = new List<DateTime>();
        var end = date.ToDateTime(_s.WorkDayEnd);
        for (var t = date.ToDateTime(_s.WorkDayStart); t.AddMinutes(_s.SlotMinutes) <= end; t = t.AddMinutes(_s.SlotMinutes))
            slots.Add(clock.ToUtc(t));          // the slot must also END inside working hours

        return slots;
    }

    public DateTime GetShiftStartUtc(DateOnly date, Shift shift) =>
        clock.ToUtc(date.ToDateTime(_s.ShiftStarts[shift]));

    public bool HasShiftStarted(DateOnly date, Shift shift) => GetShiftStartUtc(date, shift) <= clock.UtcNow;
}