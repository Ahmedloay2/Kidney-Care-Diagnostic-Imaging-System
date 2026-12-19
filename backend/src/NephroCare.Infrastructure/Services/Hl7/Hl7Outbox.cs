using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Hl7;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;
using NephroCare.Infrastructure.Persistence;
using NephroCare.Infrastructure.Settings;

namespace NephroCare.Infrastructure.Services.Hl7;

/// <summary>
/// Outbox (HL7-06): builds the message now and adds a pending outbound hl7_message row to the caller's
/// DbContext, so it is saved in the same transaction as the signing or booking. The worker sends it later.
/// </summary>
public class Hl7Outbox(AppDbContext context, IOptions<Hl7Settings> options, IClock clock) : IHl7Outbox
{
    private readonly Hl7Settings _settings = options.Value;

    public async Task EnqueueAsync(AppointmentHl7Event message, CancellationToken cancellationToken = default)
    {
        var patient = await LoadPatientAsync(message.PatientId, cancellationToken);
        var doctor = await context.Staff.AsNoTracking().Include(s => s.User)
                         .FirstOrDefaultAsync(s => s.Id == message.DoctorId, cancellationToken)
                     ?? throw new InvalidOperationException($"Doctor {message.DoctorId} not found for HL7 SIU.");

        var controlId = Hl7ControlId.NewOutbound(_settings.ControlIdPrefix);
        var raw = Hl7MessageBuilder.BuildSiu(message, ToData(patient), new Hl7DoctorData(doctor.User.Guid, doctor.FullName),
            Outbound(), controlId, clock.UtcNow);
        Add(patient.Id, controlId, message.MessageType, raw);
    }

    public async Task EnqueueAsync(ReportHl7Event message, CancellationToken cancellationToken = default)
    {
        var patient = await LoadPatientAsync(message.PatientId, cancellationToken);
        var controlId = Hl7ControlId.NewOutbound(_settings.ControlIdPrefix);
        var raw = Hl7MessageBuilder.BuildOru(message, ToData(patient), Outbound(), controlId, clock.UtcNow);
        Add(patient.Id, controlId, message.MessageType, raw);
    }

    private void Add(int patientId, string controlId, string type, string raw) =>
        context.Hl7Messages.Add(new Hl7Message
        {
            PatientId = patientId,
            MessageControlId = controlId,
            MessageType = type,
            Direction = Hl7Direction.Outbound,
            ProcessingStatus = Hl7ProcessingStatus.Pending,
            RawPayload = raw
        });

    private async Task<Patient> LoadPatientAsync(int patientId, CancellationToken ct) =>
        await context.Patients.AsNoTracking().Include(p => p.User).FirstOrDefaultAsync(p => p.Id == patientId, ct)
        ?? throw new InvalidOperationException($"Patient {patientId} not found for HL7.");

    private static Hl7PatientData ToData(Patient p) =>
        new(p.NationalId, p.FullName, p.DateOfBirth, p.Gender.ToString(), p.User.Phone);

    private Hl7Parties Outbound() =>
        new(_settings.Application, _settings.Facility, _settings.ExternalApplication, _settings.ExternalFacility);
}

/// <summary>Outbound MSH-10 values: fixed prefix + 17 random hex digits (20 characters with "NC-").</summary>
public static class Hl7ControlId
{
    public static string NewOutbound(string prefix) => prefix + RandomNumberGenerator.GetHexString(17);
}
