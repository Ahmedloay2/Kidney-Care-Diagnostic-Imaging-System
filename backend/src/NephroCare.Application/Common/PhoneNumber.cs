using System.Text;
using System.Text.RegularExpressions;

namespace NephroCare.Application.Common;

public static class PhoneNumber
{
    private static readonly Regex MobileRegex = new(@"^1[0125]\d{8}$", RegexOptions.Compiled | RegexOptions.CultureInvariant);

    /// <summary>01012345678, +201012345678, 201012345678, 00201012345678 (spaces/dashes, Arabic digits) → +201012345678.</summary>
    public static bool TryNormalize(string? input, out string canonical)
    {
        canonical = string.Empty;
        if (string.IsNullOrWhiteSpace(input)) return false;

        var sb = new StringBuilder();
        foreach (var c in input)
            if (char.IsDigit(c)) sb.Append((int)char.GetNumericValue(c));
        var digits = sb.ToString();

        if (digits.StartsWith("0020")) digits = digits[2..];                       // 0020… → 20…
        if (digits.StartsWith("20") && digits.Length == 12) digits = digits[2..];
        else if (digits.StartsWith('0') && digits.Length == 11) digits = digits[1..];

        if (!MobileRegex.IsMatch(digits)) return false;

        canonical = "+20" + digits;
        return true;
    }
}