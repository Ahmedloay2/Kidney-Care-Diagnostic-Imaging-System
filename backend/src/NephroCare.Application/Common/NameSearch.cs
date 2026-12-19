using System.Text;

namespace NephroCare.Application.Common;

/// <summary>
/// Name normalization for patient search. The C# body is used for the search term;
/// inside EF queries the call is translated to the SQL function nc_normalize_name
/// (created in the PatientNameSearch migration), which applies the same rules and backs
/// the trigram index on patient.full_name.
/// </summary>
public static class NameSearch
{
    public const string SqlFunctionName = "nc_normalize_name";

    /// <summary>
    /// Lower case; strip Arabic diacritics and tatweel; unify alef forms (أ إ آ ٱ → ا),
    /// alef maqsura (ى → ي), teh marbuta (ة → ه), hamza on waw/yeh (ؤ → و, ئ → ي);
    /// collapse runs of whitespace.
    /// </summary>
    public static string Normalize(string value)
    {
        if (string.IsNullOrEmpty(value)) return string.Empty;

        var sb = new StringBuilder(value.Length);
        var lastWasSpace = false;

        foreach (var raw in value.ToLowerInvariant())
        {
            if (raw is >= 'ً' and <= 'ْ' or 'ٰ' or 'ـ') continue;   // harakat, dagger alef, tatweel

            var c = raw switch
            {
                'أ' or 'إ' or 'آ' or 'ٱ' => 'ا',             // أ إ آ ٱ → ا
                'ى' => 'ي',                                                  // ى → ي
                'ة' => 'ه',                                                  // ة → ه
                'ؤ' => 'و',                                                  // ؤ → و
                'ئ' => 'ي',                                                  // ئ → ي
                _ => raw
            };

            if (char.IsWhiteSpace(c))
            {
                if (lastWasSpace || sb.Length == 0) continue;
                sb.Append(' ');
                lastWasSpace = true;
                continue;
            }

            sb.Append(c);
            lastWasSpace = false;
        }

        return sb.ToString().TrimEnd();
    }

    /// <summary>Escapes LIKE wildcards so a user term is matched literally.</summary>
    public static string ToContainsPattern(string normalizedTerm) =>
        "%" + normalizedTerm.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_") + "%";
}
