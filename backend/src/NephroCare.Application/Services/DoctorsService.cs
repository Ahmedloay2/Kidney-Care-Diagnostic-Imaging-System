using Microsoft.EntityFrameworkCore;
using NephroCare.Application.DTOs.Doctors;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Mappings;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services;

public class DoctorsService(
    IRepository<Staff> staff,
    IRepository<Appointment> appointments,
    IClinicCalendar calendar,
    IClock clock) : IDoctorsService
{
    public async Task<List<DoctorResponse>> GetDoctorsAsync(CancellationToken ct = default)
    {
        var doctors = await staff.GetAllAsync(
            s => s.StaffType == StaffType.Doctor && s.User.IsActive,
            q => q.Include(s => s.User),
            ct);

        return doctors.OrderBy(d => d.FullName).Select(d => d.ToResponse()).ToList();
    }

    public async Task<SlotsResponse> GetSlotsAsync(Guid doctorId, SlotsQuery query, CancellationToken ct = default)
    {
        var date = query.Date ?? throw new ValidationException("date", "Date is required.");
        if (date < clock.LocalToday)
            throw new ValidationException("date", "Date cannot be in the past.");

        var doctor = await staff.GetByAsync(
            s => s.User.Guid == doctorId && s.StaffType == StaffType.Doctor && s.User.IsActive, ct)
            ?? throw new NotFoundException("Doctor not found.");

        var starts = calendar.GetSlotStartsUtc(date);
        if (starts.Count == 0)
            return new SlotsResponse { Date = date };                  // off-day or holiday

        // Live appointments only: cancelled and no-show rows free the slot.
        var first = starts[0];
        var last = starts[^1];
        var taken = await appointments.GetAllAsync(
            a => a.DoctorId == doctor.Id
                 && a.ScheduledAt >= first && a.ScheduledAt <= last
                 && (a.Status == AppointmentStatus.Booked
                     || a.Status == AppointmentStatus.CheckedIn
                     || a.Status == AppointmentStatus.Completed),
            cancellationToken: ct);

        var takenTimes = taken.Select(a => a.ScheduledAt).ToHashSet();
        var now = clock.UtcNow;

        return new SlotsResponse
        {
            Date = date,
            Slots = starts.Select(s => new SlotResponse
            {
                StartsAt = s,
                Available = s > now && !takenTimes.Contains(s)         // past slots of today are not bookable
            }).ToList()
        };
    }
}