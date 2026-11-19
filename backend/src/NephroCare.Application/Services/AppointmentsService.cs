using Microsoft.EntityFrameworkCore;
using NephroCare.Application.DTOs.Appointments;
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
    ICurrentUserService currentUser,
    IAuditService audit) : IAppointmentsService
{
    private const string DoubleBookingIndex = "ux_appointment_doctor_time_live";

    public async Task<AppointmentResponse> BookAsync(CreateAppointmentRequest request, CancellationToken ct = default)
    {
        // ---------- 1) time rules (422), no database needed
        var scheduled = request.ScheduledAt!.Value;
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

    private async Task<int> GetCurrentUserIdAsync(CancellationToken ct)
    {
        var guid = currentUser.UserGuid;
        var user = await users.GetByAsync(u => u.Guid == guid, ct)
            ?? throw new UnauthorizedException("Account not found or deactivated.");
        return user.Id;
    }
}