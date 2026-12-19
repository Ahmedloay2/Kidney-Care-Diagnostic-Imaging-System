using NHapi.Base.Parser;
using NHapi.Model.V25.Message;
using NephroCare.Infrastructure.Services.Hl7;
using static NephroCare.UnitTests.Hl7.Hl7TestData;
using NephroCare.Application.Interfaces.Hl7;

namespace NephroCare.UnitTests.Hl7;

public class Hl7MessageBuilderTests
{
    private static readonly Guid ReportGuid = Guid.Parse("0b6f1c9e-8a51-4c31-9d0e-3c6a5e2f7a10");
    private static readonly DateTime SignedAt = new(2026, 12, 8, 14, 5, 9, DateTimeKind.Utc);

    private static ReportHl7Event Report(string impression = "Normal kidneys.", ReportAiVolumes? ai = null) =>
        new(ReportGuid, 1, "radiology", SignedAt, impression, ai);

    [Fact]
    public void Oru_has_msh_with_version_charset_and_control_id()
    {
        var oru = Hl7MessageBuilder.BuildOru(Report(), Patient, Outbound, "NC-ABC", Now);
        var msh = Segment(oru, "MSH");

        Assert.Equal("NEPHROCARE", msh[2]);                          // MSH-3
        Assert.Equal("HIS", msh[4]);                                 // MSH-5
        Assert.Equal("20261209103000+0000", msh[6]);                 // MSH-7
        Assert.Equal("ORU^R01^ORU_R01", msh[8]);                     // MSH-9
        Assert.Equal("NC-ABC", msh[9]);                              // MSH-10
        Assert.Equal("2.5", msh[11]);                                // MSH-12
        Assert.Equal("UNICODE UTF-8", msh[17]);                      // MSH-18
    }

    [Fact]
    public void Oru_pid_carries_national_id_name_birth_date_gender_and_phone()
    {
        var pid = Segment(Hl7MessageBuilder.BuildOru(Report(), Patient, Outbound, "NC-1", Now), "PID");

        Assert.Equal(MaleNationalId + "^^^^NI", pid[3]);
        Assert.Equal("Hassan^Mahmoud^Ali", pid[5]);
        Assert.Equal("19900101", pid[7]);
        Assert.Equal("M", pid[8]);
        Assert.Equal("+201012345678", pid[13]);
    }

    [Fact]
    public void Oru_obr_has_report_uuid_signed_time_and_final_status()
    {
        var obr = Segment(Hl7MessageBuilder.BuildOru(Report(), Patient, Outbound, "NC-1", Now), "OBR");

        Assert.StartsWith(ReportGuid + "^", obr[3]);
        Assert.Equal("20261208140509+0000", obr[7]);
        Assert.Equal("20261208140509+0000", obr[22]);
        Assert.Equal("F", obr[25]);
    }

    [Fact]
    public void Oru_impression_lines_become_repetitions_and_delimiters_are_escaped()
    {
        var oru = Hl7MessageBuilder.BuildOru(Report("Line one | pipe\r\nLine two ^ caret"), Patient, Outbound, "NC-1", Now);
        var obx = Segment(oru, "OBX");

        Assert.Equal("TX", obx[2]);
        Assert.StartsWith("IMPRESSION^", obx[3]);
        Assert.Equal(@"Line one \F\ pipe~Line two \S\ caret", obx[5]);
        Assert.Equal("F", obx[11]);
    }

    [Fact]
    public void Oru_adds_numeric_volume_rows_in_ml_only_for_present_values()
    {
        var oru = Hl7MessageBuilder.BuildOru(Report(ai: new ReportAiVolumes(152.4m, 148m, null, false)),
            Patient, Outbound, "NC-1", Now);

        Assert.Equal(3, Count(oru, "OBX"));
        var left = Segment(oru, "OBX", 1);
        Assert.Equal(["2", "NM"], left[1..3]);
        Assert.StartsWith("LKV^", left[3]);
        Assert.Equal("152.4", left[5]);
        Assert.StartsWith("mL^", left[6]);
        var right = Segment(oru, "OBX", 2);
        Assert.StartsWith("RKV^", right[3]);
        Assert.Equal("148", right[5]);
    }

    [Fact]
    public void Oru_round_trips_through_the_nhapi_parser()
    {
        var oru = Hl7MessageBuilder.BuildOru(Report(ai: new ReportAiVolumes(1, 2, 3, true)), Patient, Outbound, "NC-1", Now);
        var parsed = Assert.IsType<ORU_R01>(new PipeParser().Parse(oru));

        Assert.Equal("NC-1", parsed.MSH.MessageControlID.Value);
        Assert.Equal(4, parsed.GetPATIENT_RESULT(0).GetORDER_OBSERVATION(0).OBSERVATIONRepetitionsUsed);
    }

    [Theory]
    [InlineData("SIU^S12", "booked")]
    [InlineData("SIU^S13", "booked")]
    [InlineData("SIU^S15", "cancelled")]
    public void Siu_has_trigger_schedule_patient_and_doctor(string type, string status)
    {
        var appointmentGuid = Guid.NewGuid();
        var doctorGuid = Guid.NewGuid();
        var siu = Hl7MessageBuilder.BuildSiu(
            new AppointmentHl7Event(type, appointmentGuid, 1, 2, "consultation", status, SignedAt),
            Patient, new Hl7DoctorData(doctorGuid, "Dr. Sara Mostafa Kamel"), Outbound, "NC-2", Now);

        Assert.Equal(type + "^SIU_S12", Segment(siu, "MSH")[8]);
        var sch = Segment(siu, "SCH");
        Assert.StartsWith(appointmentGuid + "^", sch[1]);
        Assert.Equal("consultation", sch[8]);
        Assert.Equal("^^^20261208140509+0000", sch[11]);
        Assert.Equal(status, sch[25]);
        Assert.Equal(1, Count(siu, "PID"));
        var aip = Segment(siu, "AIP");
        Assert.Equal($"{doctorGuid}^Kamel^Sara^Mostafa^^Dr", aip[3]);
        Assert.Equal("ATTENDING", aip[4]);
    }

    [Fact]
    public void Siu_rejects_other_triggers()
    {
        var appointment = new AppointmentHl7Event("SIU^S14", Guid.NewGuid(), 1, 2, "consultation", "booked", SignedAt);
        Assert.Throws<ArgumentException>(() =>
            Hl7MessageBuilder.BuildSiu(appointment, Patient, new Hl7DoctorData(Guid.NewGuid(), "A B"), Outbound, "NC-3", Now));
    }

    [Fact]
    public void Ack_echoes_control_id_and_cuts_the_text_to_80_characters()
    {
        var ack = Hl7MessageBuilder.BuildAck("AE", "MSG0001", "A04", new string('x', 200) + "\rsecond line",
            Outbound, "NC-4", Now);

        Assert.Equal("ACK^A04^ACK", Segment(ack, "MSH")[8]);
        var msa = Segment(ack, "MSA");
        Assert.Equal("AE", msa[1]);
        Assert.Equal("MSG0001", msa[2]);
        Assert.Equal(80, msa[3].Length);
    }

    [Theory]
    [InlineData("Mahmoud", "", "", "Mahmoud")]
    [InlineData("Mahmoud Hassan", "Mahmoud", "", "Hassan")]
    [InlineData("  Mahmoud  Ali Omar   Hassan ", "Mahmoud", "Ali Omar", "Hassan")]
    public void SplitName_puts_the_last_word_in_the_family_name(string full, string given, string middle, string family) =>
        Assert.Equal((given, middle, family), Hl7MessageBuilder.SplitName(full));

    [Fact]
    public void Outbound_control_ids_use_the_prefix_and_fit_the_column()
    {
        var a = Hl7ControlId.NewOutbound("NC-");
        var b = Hl7ControlId.NewOutbound("NC-");

        Assert.StartsWith("NC-", a);
        Assert.Equal(20, a.Length);                                  // message_control_id is varchar(40)
        Assert.NotEqual(a, b);
    }
}
