using System.Globalization;
using NHapi.Model.V25.Message;
using NephroCare.Application.Common;
using NephroCare.Domain.Enums;

namespace NephroCare.Infrastructure.Services.Hl7;

/// <summary>Patient fields taken from an inbound ADT^A04, already checked.</summary>
public record Hl7AdtPatient(string NationalId, string FullName, string Phone, string? InsuranceProvider);

/// <summary>
/// Maps ADT^A04 (NHapi ADT_A01 structure) to patient fields: PID-3 national ID, PID-5 name, PID-7 date of birth,
/// PID-8 gender, PID-13 phone, IN1-4 insurance. Birth date and gender must agree with the national ID,
/// which is where NephroCare takes them from.
/// </summary>
public static class AdtA04Mapper
{
    public static (Hl7AdtPatient? Patient, List<string> Errors) Map(ADT_A01 adt, DateOnly today)
    {
        var errors = new List<string>();
        var pid = adt.PID;

        // PID-3: the identifier typed NI, else the first one
        string? nationalIdText = null;
        var ids = pid.GetPatientIdentifierList();
        var national = ids.FirstOrDefault(i => string.Equals(i.IdentifierTypeCode.Value, "NI", StringComparison.OrdinalIgnoreCase))
                       ?? ids.FirstOrDefault();
        nationalIdText = national?.IDNumber.Value?.Trim();

        NationalId? nationalId = null;
        if (string.IsNullOrEmpty(nationalIdText)) errors.Add("PID-3 national ID is missing.");
        else if (!NationalId.TryParse(nationalIdText, today, out nationalId, out var idError)) errors.Add($"PID-3 {idError}");

        // PID-5: given, middle names, family
        var name = pid.PatientNameRepetitionsUsed > 0 ? pid.GetPatientName(0) : null;
        var fullName = name is null ? "" : string.Join(' ', new[]
        {
            name.GivenName.Value, name.SecondAndFurtherGivenNamesOrInitialsThereof.Value, name.FamilyName.Surname.Value
        }.Where(p => !string.IsNullOrWhiteSpace(p)).Select(p => p!.Trim()));
        if (fullName.Length == 0) errors.Add("PID-5 patient name is missing.");
        else if (fullName.Length > 120) errors.Add("PID-5 patient name is longer than 120 characters.");

        // PID-7: must match the birth date in the national ID
        var dobText = pid.DateTimeOfBirth.Time.Value?.Trim();
        if (string.IsNullOrEmpty(dobText)) errors.Add("PID-7 date of birth is missing.");
        else if (dobText.Length < 8 || !DateOnly.TryParseExact(dobText[..8], "yyyyMMdd", CultureInfo.InvariantCulture,
                     DateTimeStyles.None, out var dob))
            errors.Add("PID-7 date of birth is not a valid date (yyyyMMdd).");
        else if (nationalId is not null && dob != nationalId.DateOfBirth)
            errors.Add("PID-7 date of birth does not match the national ID.");

        // PID-8: M or F, must match the gender digit in the national ID
        var sex = pid.AdministrativeSex.Value?.Trim().ToUpperInvariant();
        Gender? gender = sex switch { "M" => Gender.Male, "F" => Gender.Female, _ => null };
        if (string.IsNullOrEmpty(sex)) errors.Add("PID-8 gender is missing.");
        else if (gender is null) errors.Add("PID-8 gender must be M or F.");
        else if (nationalId is not null && gender != nationalId.Gender)
            errors.Add("PID-8 gender does not match the national ID.");

        // PID-13: XTN-1, else XTN-12 (unformatted), else area code + local number
        string? phoneText = null;
        if (pid.PhoneNumberHomeRepetitionsUsed > 0)
        {
            var xtn = pid.GetPhoneNumberHome(0);
            phoneText = FirstNonEmpty(xtn.TelephoneNumber.Value, xtn.UnformattedTelephoneNumber.Value,
                (xtn.AreaCityCode.Value ?? "") + (xtn.LocalNumber.Value ?? ""));
        }
        var phone = "";
        if (string.IsNullOrEmpty(phoneText)) errors.Add("PID-13 phone is missing.");
        else if (!PhoneNumber.TryNormalize(phoneText, out phone)) errors.Add("PID-13 is not a valid Egyptian mobile phone.");

        // IN1-4: optional
        string? insurance = null;
        if (adt.INSURANCERepetitionsUsed > 0)
        {
            var in1 = adt.GetINSURANCE(0).IN1;
            if (in1.InsuranceCompanyNameRepetitionsUsed > 0)
                insurance = in1.GetInsuranceCompanyName(0).OrganizationName.Value?.Trim();
        }
        if (insurance is { Length: > 80 }) errors.Add("IN1-4 insurance company name is longer than 80 characters.");
        if (string.IsNullOrEmpty(insurance)) insurance = null;

        return errors.Count > 0
            ? (null, errors)
            : (new Hl7AdtPatient(nationalId!.Value, fullName, phone, insurance), errors);
    }

    private static string? FirstNonEmpty(params string?[] values) =>
        values.Select(v => v?.Trim()).FirstOrDefault(v => !string.IsNullOrEmpty(v));
}
