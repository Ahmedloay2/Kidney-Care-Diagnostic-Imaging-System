using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using NHapi.Base;
using NHapi.Base.Parser;
using NHapi.Model.V25.Message;
using NephroCare.Application.DTOs.Patients;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;
using NephroCare.Infrastructure.Persistence;
using NephroCare.Infrastructure.Settings;

namespace NephroCare.Infrastructure.Services.Hl7;

/// <summary>The MSH fields needed before a full parse (read by hand, so even a broken message gets an ACK).</summary>
public sealed record MshHeader(string SendingApplication, string SendingFacility, string ReceivingApplication,
    string ReceivingFacility, string MessageCode, string TriggerEvent, string ControlId, string Version)
{
    public string MessageType => TriggerEvent.Length == 0 ? MessageCode : $"{MessageCode}^{TriggerEvent}";

    public static MshHeader? TryRead(string raw)
    {
        var text = raw.TrimStart('\r', '\n', ' ', '\t');
        if (text.Length < 8 || !text.StartsWith("MSH", StringComparison.Ordinal)) return null;

        var fieldSep = text[3];
        var first = text.Split(['\r', '\n'], 2)[0];
        var fields = first.Split(fieldSep);
        if (fields.Length < 2 || fields[1].Length == 0) return null;
        var compSep = fields[1][0];

        string Field(int n) => n - 1 < fields.Length ? fields[n - 1].Trim() : "";     // MSH-1 is the separator itself
        string Comp(int n, int c = 0) { var parts = Field(n).Split(compSep); return c < parts.Length ? parts[c].Trim() : ""; }

        return new MshHeader(Comp(3), Comp(4), Comp(5), Comp(6), Comp(9).ToUpperInvariant(), Comp(9, 1).ToUpperInvariant(),
            Field(10), Comp(12));
    }
}

/// <summary>
/// HL7-01 / HL7-02. Handles one inbound message: stores the raw text, checks version, receiver and type,
/// and runs the ADT^A04 handler. Returns the ACK to send back:
/// AA accepted or duplicate control ID (a duplicate creates nothing); AE a business rule failed (reason stored);
/// AR unparsable, unsupported type or version, or wrong receiver.
/// </summary>
public class Hl7InboundProcessor(
    AppDbContext context,
    IPatientsService patients,
    IOptions<Hl7Settings> options,
    IClock clock,
    ILogger<Hl7InboundProcessor> logger)
{
    public const string SupportedType = "ADT^A04";
    private const int MaxTypeLength = 10;                       // hl7_message.message_type
    private const int MaxControlIdLength = 40;                  // hl7_message.message_control_id
    private readonly Hl7Settings _settings = options.Value;

    public async Task<string> ProcessAsync(string raw, CancellationToken ct = default)
    {
        var header = MshHeader.TryRead(raw);
        if (header is null)
            return await StoreRejectedAsync(raw, null, "UNKNOWN", "Unparsable message: it does not start with a valid MSH segment.", ct);
        if (header.ControlId.Length == 0)
            return await StoreRejectedAsync(raw, header, header.MessageType, "MSH-10 message control ID is missing.", ct);
        if (header.ControlId.Length > MaxControlIdLength)
            return await StoreRejectedAsync(raw, header, header.MessageType, $"MSH-10 is longer than {MaxControlIdLength} characters.", ct);

        // repeated control ID: AA, nothing new is created
        if (await context.Hl7Messages.AnyAsync(m => m.MessageControlId == header.ControlId, ct))
            return Ack(header, Hl7AckCode.AA, "Duplicate message control ID: already received.");

        var row = new Hl7Message
        {
            MessageControlId = header.ControlId,
            MessageType = Truncate(header.MessageType.Length == 0 ? "UNKNOWN" : header.MessageType, MaxTypeLength),
            Direction = Hl7Direction.Inbound,
            ProcessingStatus = Hl7ProcessingStatus.Received,
            RawPayload = raw
        };
        context.Hl7Messages.Add(row);
        try
        {
            await context.SaveChangesAsync(ct);                  // the unique index settles two copies arriving together
        }
        catch (DbUpdateException)
        {
            context.ChangeTracker.Clear();
            if (await context.Hl7Messages.AnyAsync(m => m.MessageControlId == header.ControlId, ct))
                return Ack(header, Hl7AckCode.AA, "Duplicate message control ID: already received.");
            throw;
        }

        if (header.Version != Hl7MessageBuilder.Version)
            return await FinishAsync(row, header, Hl7AckCode.AR, $"Unsupported HL7 version '{header.Version}': only {Hl7MessageBuilder.Version} is accepted.", null, ct);
        if (!string.Equals(header.ReceivingApplication, _settings.Application, StringComparison.OrdinalIgnoreCase))
            return await FinishAsync(row, header, Hl7AckCode.AR, $"Wrong receiver: MSH-5 is '{header.ReceivingApplication}', expected '{_settings.Application}'.", null, ct);
        if (header.MessageType != SupportedType)
            return await FinishAsync(row, header, Hl7AckCode.AR, $"Unsupported message type '{header.MessageType}': only {SupportedType} is accepted.", null, ct);

        ADT_A01 adt;
        try
        {
            if (new PipeParser().Parse(raw) is not ADT_A01 parsed)
                return await FinishAsync(row, header, Hl7AckCode.AR, "Unparsable message: not an ADT_A01 structure.", null, ct);
            adt = parsed;
        }
        catch (HL7Exception ex)
        {
            return await FinishAsync(row, header, Hl7AckCode.AR, $"Unparsable message: {ex.Message}", null, ct);
        }

        return await HandleAdtA04Async(row, header, adt, ct);
    }

    // ------------------------------------------------------------------ ADT^A04 -> create the patient

    private async Task<string> HandleAdtA04Async(Hl7Message row, MshHeader header, ADT_A01 adt, CancellationToken ct)
    {
        var (mapped, errors) = AdtA04Mapper.Map(adt, clock.LocalToday);
        if (mapped is null)
            return await FinishAsync(row, header, Hl7AckCode.AE, string.Join(" ", errors), null, ct);

        try
        {
            await patients.RegisterFromHl7Async(new CreatePatientRequest
            {
                NationalId = mapped.NationalId,
                FullName = mapped.FullName,
                Phone = mapped.Phone,
                InsuranceProvider = mapped.InsuranceProvider
            }, header.ControlId, ct);
        }
        catch (ValidationException ex)
        {
            return await FinishAsync(row, header, Hl7AckCode.AE,
                string.Join(" ", ex.Errors.Select(e => $"{e.Property}: {e.Error}")), null, ct);
        }
        catch (AppException ex)                                  // conflict: existing patient or phone
        {
            return await FinishAsync(row, header, Hl7AckCode.AE, ex.Message, null, ct);
        }
        catch (DbUpdateException)                                // same patient created at the same moment
        {
            return await FinishAsync(row, header, Hl7AckCode.AE, "A patient with this national ID or phone already exists.", null, ct);
        }

        var patientId = await context.Patients.Where(p => p.NationalId == mapped.NationalId)
            .Select(p => (int?)p.Id).FirstOrDefaultAsync(ct);
        logger.LogInformation("HL7 {ControlId}: patient created from ADT^A04", header.ControlId);
        return await FinishAsync(row, header, Hl7AckCode.AA, null, patientId, ct);
    }

    // ------------------------------------------------------------------ helpers

    private async Task<string> FinishAsync(Hl7Message row, MshHeader header, Hl7AckCode code, string? error,
        int? patientId, CancellationToken ct)
    {
        context.ChangeTracker.Clear();                           // drop anything a failed handler left behind
        context.Hl7Messages.Attach(row);
        row.AckCode = code;
        row.ProcessingStatus = code == Hl7AckCode.AA ? Hl7ProcessingStatus.Processed : Hl7ProcessingStatus.Error;
        row.ErrorDetail = error;
        row.PatientId = patientId ?? row.PatientId;
        await context.SaveChangesAsync(ct);

        if (code != Hl7AckCode.AA)
            logger.LogWarning("HL7 {ControlId} answered {Code}: {Reason}", header.ControlId, code, error);
        return Ack(header, code, error);
    }

    /// <summary>Stores a message we cannot identify (bad MSH or control ID) and answers AR.</summary>
    private async Task<string> StoreRejectedAsync(string raw, MshHeader? header, string type, string reason, CancellationToken ct)
    {
        context.ChangeTracker.Clear();
        context.Hl7Messages.Add(new Hl7Message
        {
            MessageControlId = "INVALID-" + RandomNumberGenerator.GetHexString(24),
            MessageType = Truncate(type.Length == 0 ? "UNKNOWN" : type, MaxTypeLength),
            Direction = Hl7Direction.Inbound,
            ProcessingStatus = Hl7ProcessingStatus.Error,
            AckCode = Hl7AckCode.AR,
            ErrorDetail = reason,
            RawPayload = raw
        });
        await context.SaveChangesAsync(ct);
        logger.LogWarning("HL7 message rejected (AR): {Reason}", reason);
        return Ack(header, Hl7AckCode.AR, reason);
    }

    private string Ack(MshHeader? header, Hl7AckCode code, string? text) =>
        Hl7MessageBuilder.BuildAck(code.ToString(), header?.ControlId, header?.TriggerEvent is { Length: > 0 } t ? t : null, text,
            new Hl7Parties(_settings.Application, _settings.Facility,
                header?.SendingApplication ?? "", header?.SendingFacility ?? ""),
            Hl7ControlId.NewOutbound(_settings.ControlIdPrefix), clock.UtcNow);

    /// <summary>ACK for a message that could not be processed at all (for example the database is down).</summary>
    public string InternalErrorAck(string raw) =>
        Ack(MshHeader.TryRead(raw), Hl7AckCode.AE, "Internal error: the message was not processed. Send it again later.");

    private static string Truncate(string value, int max) => value.Length <= max ? value : value[..max];
}
