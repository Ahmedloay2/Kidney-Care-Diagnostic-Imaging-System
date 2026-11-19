using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using NephroCare.Application.DTOs.Appointments;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Mappings;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services;

public class AppointmentsService(
    IRepository<Appointment> appointments,
    IRepository<Patient> patients,
    IRepository<Staff> staff,
    IRepository<AppUser> users,
    IClinicCalendar calendar,
    IClock clock,
    IHl7Outbox hl7Outbox,
    IUnitOfWork unitOfWork,
    IAppointmentTransitions transitions,
    ICurrentUserService currentUser,
    IAuditService audit) : IAppointmentsService
{
    private const string DoubleBookingIndex = "ux_appointment_doctor_time_live";
    private const string StatusError = "Status must be booked, checked_in, completed, cancelled or no_show.";

    private static readonly Func<IQueryable<Appointment>, IIncludableQueryable<Appointment, object>> WithPeople =
        q => q.Include(a => a.Patient).ThenInclude(p => p.User)
              .Include(a => a.Doctor).ThenInclude(d => d.User);

    private static readonly Func<IQueryable<Appointment>, IIncludableQueryable<Appointment, object>> WithPeopleAndStudy =
        q => q.Include(a => a.Patient).ThenInclude(p => p.User)
              .Include(a => a.Doctor).ThenInclude(d => d.User)
              .Include(a => a.ImagingStudy);

    private static IOrderedQueryable<Appointment> Newest(IQueryable<Appointment> q) =>
        q.OrderByDescending(a => a.ScheduledAt).ThenByDescending(a => a.Id);

    private static IOrderedQueryable<Appointment> Chronological(IQueryable<Appointment> q) =>
        q.OrderBy(a => a.ScheduledAt).ThenBy(a => a.Id);

    public async Task<AppointmentResponse> BookAsync(CreateAppointmentRequest request, CancellationToken ct = default)
    {
        // ---------- 1) time rules (422), no database needed
        var scheduledUtc = ValidateSlot(request.ScheduledAt!.Value);

        // ---------- 2) patient and doctor (404, then 422)
        var patientGuid = request.PatientId!.Value;
        var doctorGuid = request.DoctorId!.Value;

        var patient = await patients.GetByAsync(p => p.User.Guid == patientGuid, q => q.Include(p => p.User), ct)
            ?? throw new NotFoundException("Patient not found.");
        var doctor = await staff.GetByAsync(s => s.User.Guid == doctorGuid, q => q.Include(s => s.User), ct)
            ?? throw new NotFoundException("Doctor not found.");

        if (doctor.StaffType != StaffType.Doctor)
            throw new ValidationException("doctor_id", "The selected staff member is not a doctor.");
        if (!doctor.User.IsActive)
            throw new ValidationException("doctor_id", "The doctor is not active.");
        if (!patient.User.IsActive)
            throw new ValidationException("patient_id", "The patient is not active.");

        // ---------- 3) friendly 409 (the unique index below is the real guard against races)
        var taken = await appointments.ExistByAsync(
            a => a.DoctorId == doctor.Id && a.ScheduledAt == scheduledUtc
                 && (a.Status == AppointmentStatus.Booked
                     || a.Status == AppointmentStatus.CheckedIn
                     || a.Status == AppointmentStatus.Completed), ct);
        if (taken) throw new ConflictException("This slot is already booked.");

        // ---------- 4) save appointment + audit + HL7 in one transaction
        var actorId = await GetCurrentUserIdAsync(ct);
        var appointment = new Appointment
        {
            PatientId = patient.Id,
            DoctorId = doctor.Id,
            Patient = patient,
            Doctor = doctor,
            Type = request.Type!.Value,
            ScheduledAt = scheduledUtc,
            Status = AppointmentStatus.Booked
        };

        try
        {
            await unitOfWork.ExecuteInTransactionAsync(async () =>
            {
                await appointments.AddAsync(appointment, ct);
                await unitOfWork.SaveChangesAsync(ct);                 // generates appointment.Id
                await audit.LogAsync(actorId, "appointment_book", "appointment", appointment.Id,
                    new { patient_id = patientGuid, doctor_id = doctorGuid, type = appointment.Type.ToString(), scheduled_at = scheduledUtc }, ct);
                await hl7Outbox.EnqueueAsync(new AppointmentHl7Event(
                    "SIU^S12", appointment.Guid, patient.Id, doctor.Id,
                    appointment.Type.ToString(), appointment.Status.ToString(), scheduledUtc), ct);
                await unitOfWork.SaveChangesAsync(ct);
            }, ct);
        }
        catch (DbUpdateException ex) when (ex.InnerException?.Message.Contains(DoubleBookingIndex) == true)
        {
            throw new ConflictException("This slot is already booked.");   // lost a race with another receptionist
        }

        return appointment.ToResponse();
    }

    public async Task<PagedResult<AppointmentResponse>> GetAppointmentsAsync(
        AppointmentListQuery query, CancellationToken ct = default)
    {
        AppointmentStatus? status = null;
        if (!string.IsNullOrWhiteSpace(query.Status))
            status = ParseStatus(query.Status) ?? throw new ValidationException("status", StatusError);

        // "date" is a clinic-local day, so convert both edges to UTC
        DateTime? from = null, to = null;
        if (query.Date is DateOnly day)
        {
            from = clock.ToUtc(day.ToDateTime(TimeOnly.MinValue));
            to = clock.ToUtc(day.AddDays(1).ToDateTime(TimeOnly.MinValue));
        }

        // a doctor only ever sees their own appointments
        int? ownDoctorId = null;
        if (IsDoctor())
        {
            var myGuid = currentUser.UserGuid;
            var me = await staff.GetByAsync(s => s.User.Guid == myGuid, ct)
                ?? throw new ForbiddenException("Doctor profile not found.");
            ownDoctorId = me.Id;
        }

        var doctorGuid = query.Doctor;
        var patientGuid = query.Patient;

        // daily list reads best oldest-first; everything else newest-first
        Func<IQueryable<Appointment>, IOrderedQueryable<Appointment>> order = Newest;
        if (query.Date is not null) order = Chronological;

        var (items, total) = await appointments.GetPageAsync(
            a => (ownDoctorId == null || a.DoctorId == ownDoctorId)
                 && (doctorGuid == null || a.Doctor.User.Guid == doctorGuid)
                 && (patientGuid == null || a.Patient.User.Guid == patientGuid)
                 && (status == null || a.Status == status)
                 && (from == null || (a.ScheduledAt >= from && a.ScheduledAt < to)),
            order, query.Page, query.PageSize, WithPeople, ct);

        return new PagedResult<AppointmentResponse>(items.Select(a => a.ToResponse()).ToList(), total);
    }

    public async Task<AppointmentResponse> GetAppointmentAsync(Guid appointmentId, CancellationToken ct = default)
    {
        var appointment = await appointments.GetByAsync(a => a.Guid == appointmentId, WithPeople, ct)
            ?? throw new NotFoundException("Appointment not found.");
        return appointment.ToResponse();
    }

    public async Task<AppointmentResponse> CheckInAsync(Guid appointmentId, CancellationToken ct = default)
    {
        var a = await LoadAsync(appointmentId, ct);

        if (a.Status != AppointmentStatus.Booked)
            throw new ConflictException("Only a booked appointment can be checked in.");
        if (DateOnly.FromDateTime(clock.ToLocal(a.ScheduledAt)) != clock.LocalToday)
            throw new ValidationException("scheduled_at", "Check-in is only possible on the appointment's day.");

        return await TransitionAsync(a, [AppointmentStatus.Booked], AppointmentStatus.CheckedIn,
            "appointment_check_in", hl7Type: null, ct);
    }

    public async Task<AppointmentResponse> CancelAsync(Guid appointmentId, CancellationToken ct = default)
    {
        var a = await LoadAsync(appointmentId, ct);

        if (a.Status is not (AppointmentStatus.Booked or AppointmentStatus.CheckedIn))
            throw new ConflictException("Only a booked or checked-in appointment can be cancelled.");
        if (HasLinkedStudy(a))
            throw new ConflictException("A CT read with a linked study cannot be cancelled.");

        return await TransitionAsync(a, [AppointmentStatus.Booked, AppointmentStatus.CheckedIn],
            AppointmentStatus.Cancelled, "appointment_cancel", hl7Type: "SIU^S15", ct);
    }

    public async Task<AppointmentResponse> MarkNoShowAsync(Guid appointmentId, CancellationToken ct = default)
    {
        var a = await LoadAsync(appointmentId, ct);

        if (a.Status != AppointmentStatus.Booked)
            throw new ConflictException("Only a booked appointment can be marked as no-show.");
        if (HasLinkedStudy(a))
            throw new ConflictException("A CT read with a linked study cannot be marked as no-show.");
        if (a.ScheduledAt > clock.UtcNow)
            throw new ValidationException("scheduled_at", "The appointment time has not passed yet.");

        return await TransitionAsync(a, [AppointmentStatus.Booked], AppointmentStatus.NoShow,
            "appointment_no_show", hl7Type: null, ct);
    }

    public async Task<AppointmentResponse> RescheduleAsync(
        Guid appointmentId, RescheduleAppointmentRequest request, CancellationToken ct = default)
    {
        var a = await LoadAsync(appointmentId, ct);

        if (a.Status != AppointmentStatus.Booked)
            throw new ConflictException("Only a booked appointment can be rescheduled.");

        var newUtc = ValidateSlot(request.ScheduledAt!.Value);
        if (newUtc == a.ScheduledAt)
            throw new ValidationException("scheduled_at", "The appointment is already scheduled at this time.");

        var taken = await appointments.ExistByAsync(
            x => x.DoctorId == a.DoctorId && x.ScheduledAt == newUtc && x.Id != a.Id
                 && (x.Status == AppointmentStatus.Booked
                     || x.Status == AppointmentStatus.CheckedIn
                     || x.Status == AppointmentStatus.Completed), ct);
        if (taken) throw new ConflictException("This slot is already booked.");

        var actorId = await GetCurrentUserIdAsync(ct);
        var oldUtc = a.ScheduledAt;

        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            var result = await transitions.TryRescheduleAsync(a, newUtc, ct);
            if (result == RescheduleResult.SlotTaken)
                throw new ConflictException("This slot is already booked.");
            if (result == RescheduleResult.StatusChanged)
                throw new ConflictException("The appointment was changed by someone else. Reload and try again.");

            await audit.LogAsync(actorId, "appt_reschedule", "appointment", a.Id,
                new { from = oldUtc, to = newUtc }, ct);
            await hl7Outbox.EnqueueAsync(new AppointmentHl7Event(
                "SIU^S13", a.Guid, a.PatientId, a.DoctorId,
                a.Type.ToString(), a.Status.ToString(), newUtc), ct);
            await unitOfWork.SaveChangesAsync(ct);               // saves the audit row
        }, ct);

        return a.ToResponse();
    }

    // ---- shared helpers

    // Time rules shared by booking and rescheduling (all 422). Returns the time in UTC.
    private DateTime ValidateSlot(DateTime scheduled)
    {
        if (scheduled.Kind == DateTimeKind.Unspecified)
            throw new ValidationException("scheduled_at", "scheduled_at must include a UTC offset, e.g. 2026-11-22T07:00:00Z.");

        var scheduledUtc = scheduled.ToUniversalTime();
        if (scheduledUtc <= clock.UtcNow)
            throw new ValidationException("scheduled_at", "Appointment time must be in the future.");

        var localDate = DateOnly.FromDateTime(clock.ToLocal(scheduledUtc));
        if (!calendar.IsWorkingDay(localDate))
            throw new ValidationException("scheduled_at", "The clinic is closed on this day.");
        if (!calendar.GetSlotStartsUtc(localDate).Contains(scheduledUtc))
            throw new ValidationException("scheduled_at", "Time must be on the slot grid and inside working hours.");

        return scheduledUtc;
    }

    private async Task<Appointment> LoadAsync(Guid guid, CancellationToken ct) =>
        await appointments.GetByAsync(a => a.Guid == guid, WithPeopleAndStudy, ct)
        ?? throw new NotFoundException("Appointment not found.");

    private static bool HasLinkedStudy(Appointment a) =>
        a.Type == AppointmentType.CtRead && a.ImagingStudy is not null;

    // Guarded status change + audit (+ optional SIU message) in one transaction.
    private async Task<AppointmentResponse> TransitionAsync(
        Appointment a, AppointmentStatus[] from, AppointmentStatus to,
        string auditAction, string? hl7Type, CancellationToken ct)
    {
        var actorId = await GetCurrentUserIdAsync(ct);
        var before = a.Status;

        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            if (!await transitions.TryTransitionAsync(a, from, to, ct))
                throw new ConflictException("The appointment was changed by someone else. Reload and try again.");

            await audit.LogAsync(actorId, auditAction, "appointment", a.Id,
                new { from = before.ToString(), to = to.ToString() }, ct);

            if (hl7Type is not null)
                await hl7Outbox.EnqueueAsync(new AppointmentHl7Event(
                    hl7Type, a.Guid, a.PatientId, a.DoctorId,
                    a.Type.ToString(), to.ToString(), a.ScheduledAt), ct);

            await unitOfWork.SaveChangesAsync(ct);           // saves the audit row
        }, ct);

        return a.ToResponse();
    }

    private async Task<int> GetCurrentUserIdAsync(CancellationToken ct)
    {
        var guid = currentUser.UserGuid;
        var user = await users.GetByAsync(u => u.Guid == guid, ct)
            ?? throw new UnauthorizedException("Account not found or deactivated.");
        return user.Id;
    }

    private bool IsDoctor() =>
        string.Equals(currentUser.Role, nameof(Role.Doctor), StringComparison.OrdinalIgnoreCase);

    // "checked_in" and "CheckedIn" both work; numbers like "1" do not
    private static AppointmentStatus? ParseStatus(string value)
    {
        var key = value.Trim().Replace("_", "");
        foreach (var s in Enum.GetValues<AppointmentStatus>())
            if (string.Equals(s.ToString(), key, StringComparison.OrdinalIgnoreCase)) return s;
        return null;
    }
}