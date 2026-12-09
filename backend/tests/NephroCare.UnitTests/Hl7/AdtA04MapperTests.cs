using NHapi.Base.Parser;
using NHapi.Model.V25.Message;
using NephroCare.Infrastructure.Services.Hl7;
using static NephroCare.UnitTests.Hl7.Hl7TestData;

namespace NephroCare.UnitTests.Hl7;

public class AdtA04MapperTests
{
    private static (Hl7AdtPatient? Patient, List<string> Errors) Map(string message) =>
        AdtA04Mapper.Map(Assert.IsType<ADT_A01>(new PipeParser().Parse(message)), Today);

    [Fact]
    public void Valid_message_maps_every_field()
    {
        var (patient, errors) = Map(Adt());

        Assert.Empty(errors);
        Assert.Equal(new Hl7AdtPatient(MaleNationalId, "Mahmoud Ali Hassan", "+201012345678", "Misr Insurance"), patient);
    }

    [Fact]
    public void Insurance_is_optional()
    {
        var (patient, errors) = Map(Adt(in1: null));

        Assert.Empty(errors);
        Assert.Null(patient!.InsuranceProvider);
    }

    [Fact]
    public void Identifier_typed_NI_wins_over_the_first_one()
    {
        var (patient, errors) = Map(Adt(pid3: "MRN-77^^^HIS^MR~" + MaleNationalId + "^^^^NI"));

        Assert.Empty(errors);
        Assert.Equal(MaleNationalId, patient!.NationalId);
    }

    [Theory]
    [InlineData("01012345678")]
    [InlineData("^^^^^^^^^^^01012345678")]           // XTN-12 unformatted number
    [InlineData("^^^^^010^12345678")]                // XTN-6 area code + XTN-7 local number
    public void Phone_is_read_from_any_usual_xtn_component(string pid13)
    {
        var (patient, errors) = Map(Adt(pid13: pid13));

        Assert.Empty(errors);
        Assert.Equal("+201012345678", patient!.Phone);
    }

    [Theory]
    [InlineData("", "PID-3 national ID is missing.")]
    [InlineData("1234^^^^NI", "PID-3 National ID must be exactly 14 digits.")]
    public void Bad_national_id_is_reported(string pid3, string error) =>
        Assert.Contains(error, Map(Adt(pid3: pid3)).Errors);

    [Fact]
    public void Missing_name_is_reported() =>
        Assert.Contains("PID-5 patient name is missing.", Map(Adt(pid5: "")).Errors);

    [Theory]
    [InlineData("", "PID-7 date of birth is missing.")]
    [InlineData("1990", "PID-7 date of birth is not a valid date (yyyyMMdd).")]
    [InlineData("19900102", "PID-7 date of birth does not match the national ID.")]
    public void Bad_birth_date_is_reported(string pid7, string error) =>
        Assert.Contains(error, Map(Adt(pid7: pid7)).Errors);

    [Theory]
    [InlineData("", "PID-8 gender is missing.")]
    [InlineData("U", "PID-8 gender must be M or F.")]
    [InlineData("F", "PID-8 gender does not match the national ID.")]
    public void Bad_gender_is_reported(string pid8, string error) =>
        Assert.Contains(error, Map(Adt(pid8: pid8)).Errors);

    [Theory]
    [InlineData("", "PID-13 phone is missing.")]
    [InlineData("12345", "PID-13 is not a valid Egyptian mobile phone.")]
    public void Bad_phone_is_reported(string pid13, string error) =>
        Assert.Contains(error, Map(Adt(pid13: pid13)).Errors);

    [Fact]
    public void Every_problem_is_listed_together()
    {
        var (patient, errors) = Map(Adt(pid5: "", pid8: "X", pid13: ""));

        Assert.Null(patient);
        Assert.Equal(3, errors.Count);
    }
}
