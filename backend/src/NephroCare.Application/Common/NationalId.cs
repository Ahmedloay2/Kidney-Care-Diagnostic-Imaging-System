using System.Text;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Common;

/// <summary>
/// Egyptian 14-digit national ID: C YYMMDD GG SSS G K
/// C = century (2 = 1900s, 3 = 2000s), YYMMDD = birth date, GG = governorate code,
/// SSS = sequence, G = gender digit (odd male, even female), K = check digit.
/// </summary>
public sealed record NationalId(string Value, DateOnly DateOfBirth, Gender Gender)
{
    private static readonly HashSet<string> GovernorateCodes =
    [
        "01", "02", "03", "04",                                            // Cairo, Alexandria, Port Said, Suez
        "11", "12", "13", "14", "15", "16", "17", "18", "19",              // Delta / Canal
        "21", "22", "23", "24", "25", "26", "27", "28", "29",              // Upper Egypt
        "31", "32", "33", "34", "35",                                      // Frontier governorates
        "88"                                                               // born abroad
    ];

    /// <summary>Validates the ID and derives birth date and gender. Returns an error message on failure.</summary>
    public static bool TryParse(string? input, DateOnly today, out NationalId? id, out string error)
    {
        id = null;
        error = string.Empty;

        var digits = ToAsciiDigits(input);
        if (digits is null || digits.Length != 14)
        {
            error = "National ID must be exactly 14 digits.";
            return false;
        }

        var centuryDigit = digits[0];
        if (centuryDigit is not ('2' or '3'))
        {
            error = "National ID century digit must be 2 or 3.";
            return false;
        }

        var century = centuryDigit == '2' ? 1900 : 2000;
        var year = century + int.Parse(digits.AsSpan(1, 2));
        var month = int.Parse(digits.AsSpan(3, 2));
        var day = int.Parse(digits.AsSpan(5, 2));

        if (month is < 1 or > 12 || day < 1 || day > DateTime.DaysInMonth(year, month))
        {
            error = "National ID contains an invalid birth date.";
            return false;
        }

        var dob = new DateOnly(year, month, day);
        if (dob > today)
        {
            error = "National ID birth date is in the future.";
            return false;
        }

        if (!GovernorateCodes.Contains(digits.Substring(7, 2)))
        {
            error = "National ID contains an invalid governorate code.";
            return false;
        }

        var genderDigit = digits[12] - '0';
        var gender = genderDigit % 2 == 1 ? Gender.Male : Gender.Female;

        id = new NationalId(digits, dob, gender);
        return true;
    }

    /// <summary>Keeps digits only (Arabic-Indic digits converted); null if any other non-space character is present.</summary>
    private static string? ToAsciiDigits(string? input)
    {
        if (string.IsNullOrWhiteSpace(input)) return null;

        var sb = new StringBuilder(14);
        foreach (var c in input.Trim())
        {
            if (char.IsDigit(c)) sb.Append((int)char.GetNumericValue(c));
            else return null;
        }
        return sb.ToString();
    }
}
