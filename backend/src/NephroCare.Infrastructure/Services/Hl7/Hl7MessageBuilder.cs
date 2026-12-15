using System.Globalization;
using NHapi.Base.Model;
using NHapi.Base.Parser;
using NHapi.Model.V25.Datatype;
using NHapi.Model.V25.Message;
using NHapi.Model.V25.Segment;
using NephroCare.Application.Interfaces.Hl7;

namespace NephroCare.Infrastructure.Services.Hl7;

/// <summary>Patient fields for PID. Plain data: the builder never sees Patient entities.</summary>
public record Hl7PatientData(string NationalId, string FullName, DateOnly DateOfBirth, string Gender, string? Phone);

/// <summary>The doctor of an appointment, sent in AIP.</summary>
public record Hl7DoctorData(Guid UserGuid, string FullName);

/// <summary>Sender and receiver for MSH-3 to MSH-6.</summary>
public record Hl7Parties(string SendingApplication, string SendingFacility, string ReceivingApplication, string ReceivingFacility);

/// <summary>
/// Builds HL7 v2.5 messages with NHapi from plain records (no reference to Reports or Appointments).
/// Times are sent in UTC with an explicit +0000 offset. Segments end with CR, as HL7 requires.
/// </summary>
public static class Hl7MessageBuilder
{
    public const string Version = "2.5";
    private static readonly PipeParser Parser = new();
    private static readonly CultureInfo Inv = CultureInfo.InvariantCulture;

    // ------------------------------------------------------------------ ORU^R01 (signed report)

    public static string BuildOru(ReportHl7Event report, Hl7PatientData patient, Hl7Parties parties,
        string controlId, DateTime nowUtc)
    {
        var msg = new ORU_R01();
        FillMsh(msg.MSH, parties, "ORU", "R01", "ORU_R01", controlId, nowUtc);

        var result = msg.GetPATIENT_RESULT(0);
        FillPid(result.PATIENT.PID, patient);

        var order = result.GetORDER_OBSERVATION(0);
        var obr = order.OBR;
        obr.SetIDOBR.Value = "1";
        obr.FillerOrderNumber.EntityIdentifier.Value = report.ReportGuid.ToString();
        obr.FillerOrderNumber.NamespaceID.Value = parties.SendingApplication;
        obr.UniversalServiceIdentifier.Identifier.Value = report.ReportType.ToUpperInvariant();
        obr.UniversalServiceIdentifier.Text.Value = ReportTitle(report.ReportType);
        obr.ObservationDateTime.Time.Value = Dtm(report.SignedAtUtc);
        obr.ResultsRptStatusChngDateTime.Time.Value = Dtm(report.SignedAtUtc);
        obr.ResultStatus.Value = "F";                                          // final

        var setId = 0;
        var impression = order.GetOBSERVATION(setId).OBX;
        FillObx(impression, ++setId, "TX", "IMPRESSION", "Impression");
        var lines = SplitLines(report.Impression);
        for (var i = 0; i < lines.Count; i++)                                  // one repetition per line: no CR inside a field
            impression.GetObservationValue(i).Data = new TX(msg) { Value = lines[i] };

        if (report.AcceptedAiVolumes is { } ai)
        {
            AddVolume(msg, order, ref setId, "LKV", "Left kidney volume", ai.LeftKidneyMl);
            AddVolume(msg, order, ref setId, "RKV", "Right kidney volume", ai.RightKidneyMl);
            AddVolume(msg, order, ref setId, "TUMV", "Tumor volume", ai.TumorMl);
        }

        return Parser.Encode(msg);
    }

    // ------------------------------------------------------------------ SIU S12 / S13 / S15 (appointment)

    public static string BuildSiu(AppointmentHl7Event appointment, Hl7PatientData patient, Hl7DoctorData doctor,
        Hl7Parties parties, string controlId, DateTime nowUtc)
    {
        var trigger = appointment.MessageType.Split('^') is [_, var t] ? t : appointment.MessageType;
        if (trigger is not ("S12" or "S13" or "S15"))
            throw new ArgumentException($"Unsupported SIU event {appointment.MessageType}.", nameof(appointment));

        var msg = new SIU_S12();                                               // S13 and S15 share the S12 structure
        FillMsh(msg.MSH, parties, "SIU", trigger, "SIU_S12", controlId, nowUtc);

        var sch = msg.SCH;
        sch.PlacerAppointmentID.EntityIdentifier.Value = appointment.AppointmentGuid.ToString();
        sch.PlacerAppointmentID.NamespaceID.Value = parties.SendingApplication;
        sch.FillerAppointmentID.EntityIdentifier.Value = appointment.AppointmentGuid.ToString();
        sch.AppointmentReason.Identifier.Value = appointment.AppointmentType;
        sch.AppointmentType.Identifier.Value = appointment.AppointmentType;
        var timing = sch.GetAppointmentTimingQuantity(0);
        timing.StartDateTime.Time.Value = Dtm(appointment.ScheduledAtUtc);
        sch.FillerStatusCode.Identifier.Value = appointment.Status;

        FillPid(msg.GetPATIENT(0).PID, patient);

        var resources = msg.GetRESOURCES(0);
        resources.RGS.SetIDRGS.Value = "1";
        var aip = resources.GetPERSONNEL_RESOURCE(0).AIP;
        aip.SetIDAIP.Value = "1";
        var person = aip.GetPersonnelResourceID(0);
        person.IDNumber.Value = doctor.UserGuid.ToString();
        var doctorName = doctor.FullName.Trim();
        if (doctorName.StartsWith("Dr.", StringComparison.OrdinalIgnoreCase) || doctorName.StartsWith("Dr ", StringComparison.OrdinalIgnoreCase))
        {
            doctorName = doctorName[3..].Trim();
            person.PrefixEgDR.Value = "Dr";                                    // XCN-6
        }
        var (given, middle, family) = SplitName(doctorName);
        person.FamilyName.Surname.Value = family;
        person.GivenName.Value = given;
        person.SecondAndFurtherGivenNamesOrInitialsThereof.Value = middle;
        aip.ResourceType.Identifier.Value = "ATTENDING";                       // AIP-4
        aip.StartDateTime.Time.Value = Dtm(appointment.ScheduledAtUtc);

        return Parser.Encode(msg);
    }

    // ------------------------------------------------------------------ ACK

    /// <summary>ACK for an inbound message. The incoming MSH fields are given as plain strings (they may be partial).</summary>
    public static string BuildAck(string code, string? incomingControlId, string? incomingTrigger, string? text,
        Hl7Parties parties, string controlId, DateTime nowUtc)
    {
        var msg = new ACK();
        FillMsh(msg.MSH, parties, "ACK", incomingTrigger ?? "", "ACK", controlId, nowUtc);
        msg.MSA.AcknowledgmentCode.Value = code;
        msg.MSA.MessageControlID.Value = incomingControlId ?? "";
        if (!string.IsNullOrWhiteSpace(text))
            msg.MSA.TextMessage.Value = Truncate(OneLine(text), 80);
        return Parser.Encode(msg);
    }

    // ------------------------------------------------------------------ helpers

    private static void FillMsh(MSH msh, Hl7Parties parties, string code, string trigger, string structure,
        string controlId, DateTime nowUtc)
    {
        msh.FieldSeparator.Value = "|";
        msh.EncodingCharacters.Value = "^~\\&";
        msh.SendingApplication.NamespaceID.Value = parties.SendingApplication;
        msh.SendingFacility.NamespaceID.Value = parties.SendingFacility;
        msh.ReceivingApplication.NamespaceID.Value = parties.ReceivingApplication;
        msh.ReceivingFacility.NamespaceID.Value = parties.ReceivingFacility;
        msh.DateTimeOfMessage.Time.Value = Dtm(nowUtc);
        msh.MessageType.MessageCode.Value = code;
        if (trigger.Length > 0) msh.MessageType.TriggerEvent.Value = trigger;
        msh.MessageType.MessageStructure.Value = structure;
        msh.MessageControlID.Value = controlId;
        msh.ProcessingID.ProcessingID.Value = "P";
        msh.VersionID.VersionID.Value = Version;
        msh.GetCharacterSet(0).Value = "UNICODE UTF-8";
    }

    private static void FillPid(PID pid, Hl7PatientData patient)
    {
        pid.SetIDPID.Value = "1";
        var id = pid.GetPatientIdentifierList(0);
        id.IDNumber.Value = patient.NationalId;
        id.IdentifierTypeCode.Value = "NI";                                    // national identifier
        var (given, middle, family) = SplitName(patient.FullName);
        var name = pid.GetPatientName(0);
        name.FamilyName.Surname.Value = family;
        name.GivenName.Value = given;
        name.SecondAndFurtherGivenNamesOrInitialsThereof.Value = middle;
        pid.DateTimeOfBirth.Time.Value = patient.DateOfBirth.ToString("yyyyMMdd", Inv);
        pid.AdministrativeSex.Value = patient.Gender.StartsWith("f", StringComparison.OrdinalIgnoreCase) ? "F" : "M";
        if (!string.IsNullOrWhiteSpace(patient.Phone))
            pid.GetPhoneNumberHome(0).TelephoneNumber.Value = patient.Phone;
    }

    private static void FillObx(OBX obx, int setId, string valueType, string code, string text)
    {
        obx.SetIDOBX.Value = setId.ToString(Inv);
        obx.ValueType.Value = valueType;
        obx.ObservationIdentifier.Identifier.Value = code;
        obx.ObservationIdentifier.Text.Value = text;
        obx.ObservationResultStatus.Value = "F";
    }

    private static void AddVolume(ORU_R01 msg, NHapi.Model.V25.Group.ORU_R01_ORDER_OBSERVATION order,
        ref int setId, string code, string text, decimal? ml)
    {
        if (ml is not decimal value) return;
        var obx = order.GetOBSERVATION(setId).OBX;
        FillObx(obx, ++setId, "NM", code, text);
        obx.GetObservationValue(0).Data = new NM(msg) { Value = value.ToString("0.##", Inv) };
        obx.Units.Identifier.Value = "mL";
        obx.Units.Text.Value = "milliliter";
    }

    /// <summary>"Mahmoud Ali Hassan" -> given Mahmoud, middle Ali, family Hassan. One word -> family only.</summary>
    public static (string Given, string Middle, string Family) SplitName(string fullName)
    {
        var parts = fullName.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        return parts.Length switch
        {
            0 => ("", "", ""),
            1 => ("", "", parts[0]),
            2 => (parts[0], "", parts[1]),
            _ => (parts[0], string.Join(' ', parts[1..^1]), parts[^1])
        };
    }

    public static string Dtm(DateTime utc) =>
        DateTime.SpecifyKind(utc, DateTimeKind.Utc).ToString("yyyyMMddHHmmss", Inv) + "+0000";

    private static List<string> SplitLines(string text)
    {
        var lines = text.Replace("\r\n", "\n").Replace('\r', '\n').Split('\n')
            .Select(l => l.TrimEnd()).Where(l => l.Length > 0).ToList();
        return lines.Count == 0 ? [""] : lines;
    }

    private static string OneLine(string text) => text.Replace("\r", " ").Replace("\n", " ");
    private static string Truncate(string text, int max) => text.Length <= max ? text : text[..max];

    private static string ReportTitle(string type) => type switch
    {
        "radiology" => "Radiology report",
        "dialysis_summary" => "Dialysis summary",
        _ => "Examination report"
    };
}
