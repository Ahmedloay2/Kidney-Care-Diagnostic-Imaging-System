using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using NephroCare.Application.DTOs.Prescriptions;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Mappings;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Services;

public class PrescriptionsService(
    IRepository<Prescription> prescriptions,
    IRepository<Examination> examinations,
    IRepository<Appointment> appointments,
    IRepository<Patient> patients,
    IRepository<Staff> staff,
    IUnitOfWork unitOfWork,
    ICurrentUserService currentUser,
    IAuditService audit) : IPrescriptionsService
{
    private static readonly Func<IQueryable<Prescription>, IIncludableQueryable<Prescription, object>> WithPeople =
        q => q.Include(p => p.Patient).ThenInclude(x => x.User)
              .Include(p => p.Doctor).ThenInclude(d => d.User);

    // ------------------------------------------------------------------ create

    public async Task<PrescriptionResponse> CreateFromAppointmentAsync(
        Guid appointmentId, CreatePrescriptionRequest request, CancellationToken ct = default)
    {
        var examination = await examinations.GetByAsync(
            e => e.Appointment.Guid == appointmentId,
            q => q.Include(e => e.Appointment).ThenInclude(a => a.Patient).ThenInclude(p => p.User), ct);

        if (examination is null)
            throw new NotFoundException(await appointments.ExistByAsync(a => a.Guid == appointmentId, ct)
                ? "No examination has been recorded for this appointment yet."
                : "Appointment not found.");

        return await CreateCoreAsync(examination.Appointment.Patient, examination.Id, request, ct);
    }

    public async Task<PrescriptionResponse> CreateForPatientAsync(
        Guid patientUserId, CreatePrescriptionRequest request, CancellationToken ct = default)
    {
        var patient = await patients.GetByAsync(p => p.User.Guid == patientUserId, q => q.Include(p => p.User), ct)
            ?? throw new NotFoundException("Patient not found.");

        return await CreateCoreAsync(patient, examinationId: null, request, ct);
    }

    private async Task<PrescriptionResponse> CreateCoreAsync(
        Patient patient, int? examinationId, CreatePrescriptionRequest request, CancellationToken ct)
    {
        var start = request.StartDate!.Value;
        ValidateRange(start, request.EndDate);

        var doctor = await GetCurrentDoctorAsync(ct);

        var prescription = new Prescription
        {
            PatientId = patient.Id,
            DoctorId = doctor.Id,
            Patient = patient,
            Doctor = doctor,
            ExaminationId = examinationId,
            DrugName = request.DrugName.Trim(),
            Dose = request.Dose.Trim(),
            Frequency = request.Frequency.Trim(),
            StartDate = start,
            EndDate = request.EndDate
        };

        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            await prescriptions.AddAsync(prescription, ct);
            await unitOfWork.SaveChangesAsync(ct);                       // generates prescription.Id
            await audit.LogAsync(doctor.UserId, "prescription_create", "prescription", prescription.Id,
                new { patient_id = patient.User.Guid, examination_id = examinationId, drug_name = prescription.DrugName }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return prescription.ToResponse();
    }

    // ------------------------------------------------------------------ patch (edit or stop)

    public async Task<PrescriptionResponse> PatchAsync(
        int prescriptionId, PatchPrescriptionRequest request, CancellationToken ct = default)
    {
        var rx = await prescriptions.GetByAsync(p => p.Id == prescriptionId, WithPeople, ct)
            ?? throw new NotFoundException("Prescription not found.");

        // dates are checked on the final values, so changing only end_date is compared with the stored start_date
        var start = request.StartDate ?? rx.StartDate;
        var end = request.EndDate ?? rx.EndDate;
        ValidateRange(start, end);

        var changed = new List<string>();

        if (TryChangeText(request.DrugName, rx.DrugName, "drug_name", out var drug))
        { rx.DrugName = drug; changed.Add("drug_name"); }
        if (TryChangeText(request.Dose, rx.Dose, "dose", out var dose))
        { rx.Dose = dose; changed.Add("dose"); }
        if (TryChangeText(request.Frequency, rx.Frequency, "frequency", out var frequency))
        { rx.Frequency = frequency; changed.Add("frequency"); }
        if (request.StartDate is not null && request.StartDate != rx.StartDate)
        { rx.StartDate = start; changed.Add("start_date"); }
        if (request.EndDate is not null && request.EndDate != rx.EndDate)
        { rx.EndDate = end; changed.Add("end_date"); }

        if (changed.Count == 0) return rx.ToResponse();                   // nothing to save

        var doctor = await GetCurrentDoctorAsync(ct);
        await audit.LogAsync(doctor.UserId, "prescription_patch", "prescription", rx.Id,
            new { changed, end_date = rx.EndDate }, ct);
        await unitOfWork.SaveChangesAsync(ct);

        return rx.ToResponse();
    }

    // ------------------------------------------------------------------ list

    public async Task<List<PrescriptionResponse>> GetForPatientAsync(Guid patientUserId, CancellationToken ct = default)
    {
        var patient = await patients.GetByAsync(p => p.User.Guid == patientUserId, ct)
            ?? throw new NotFoundException("Patient not found.");

        var items = await prescriptions.GetAllAsync(p => p.PatientId == patient.Id, WithPeople, ct);

        return items.OrderByDescending(p => p.StartDate).ThenByDescending(p => p.Id)
                    .Select(p => p.ToResponse()).ToList();
    }

    // ------------------------------------------------------------------ helpers

    private static void ValidateRange(DateOnly start, DateOnly? end)
    {
        if (end is DateOnly e && e < start)
            throw new ValidationException("end_date", "end_date cannot be before start_date.");
    }

    // null = not sent; whitespace only = invalid; same as stored = no change
    private static bool TryChangeText(string? incoming, string current, string field, out string value)
    {
        value = current;
        if (incoming is null) return false;

        var trimmed = incoming.Trim();
        if (trimmed.Length == 0) throw new ValidationException(field, $"{field} cannot be empty.");
        if (trimmed == current) return false;

        value = trimmed;
        return true;
    }

    private async Task<Staff> GetCurrentDoctorAsync(CancellationToken ct)
    {
        var guid = currentUser.UserGuid;
        return await staff.GetByAsync(s => s.User.Guid == guid, q => q.Include(s => s.User), ct)
            ?? throw new ForbiddenException("Doctor profile not found.");
    }
}