using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services;

public class AppointmentNoShowService(
    IRepository<Appointment> appointments,
    IAppointmentTransitions transitions,
    IClock clock,
    IUnitOfWork unitOfWork,
    IAuditService audit) : IAppointmentNoShowService
{
    // start of today in the clinic time zone, as UTC
    private DateTime StartOfTodayUtc() => clock.ToUtc(clock.LocalToday.ToDateTime(TimeOnly.MinValue));

    public async Task<List<int>> FindOverdueIdsAsync(CancellationToken ct = default)
    {
        var cutoff = StartOfTodayUtc();
        var overdue = await appointments.GetAllAsync(
            a => a.Type == AppointmentType.Consultation
                 && a.Status == AppointmentStatus.Booked
                 && a.ScheduledAt < cutoff,
            cancellationToken: ct);

        return overdue.Select(a => a.Id).ToList();
    }

    public async Task<bool> MarkNoShowAsync(int appointmentId, CancellationToken ct = default)
    {
        var cutoff = StartOfTodayUtc();
        var a = await appointments.GetByAsync(x => x.Id == appointmentId, ct);

        // re-check: it may have been checked in or cancelled since the list was read
        if (a is null || a.Type != AppointmentType.Consultation
            || a.Status != AppointmentStatus.Booked || a.ScheduledAt >= cutoff)
            return false;

        var done = false;
        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            if (!await transitions.TryTransitionAsync(a, [AppointmentStatus.Booked], AppointmentStatus.NoShow, ct))
                return;                                                  // someone else changed it first

            // user is null = system action
            await audit.LogAsync(null, "appt_auto_no_show", "appointment", a.Id,
                new { scheduled_at = a.ScheduledAt }, ct);
            await unitOfWork.SaveChangesAsync(ct);
            done = true;
        }, ct);

        return done;
    }
}