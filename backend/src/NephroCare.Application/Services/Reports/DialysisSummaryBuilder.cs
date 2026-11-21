using System.Globalization;
using System.Text;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services.Reports;

/// <summary>
/// Pre-fills a dialysis summary draft (REP-05) from the patient's sessions. Pure, no database access.
/// Weight gain follows HD-09: pre-weight minus the previous completed session's post-weight.
/// </summary>
public static class DialysisSummaryBuilder
{
    /// <param name="sessions">All of the patient's sessions dated on or before <paramref name="to"/>
    /// (earlier ones are needed for the first weight gain in the range).</param>
    /// <param name="dryWeightKg">Dry weight of the current (or most recent) plan, if any.</param>
    public static string Build(IReadOnlyCollection<DialysisSession> sessions, DateOnly from, DateOnly to, decimal? dryWeightKg)
    {
        var inv = CultureInfo.InvariantCulture;
        var inRange = sessions.Where(s => s.SessionDate >= from && s.SessionDate <= to).ToList();

        var completed = inRange.Count(s => s.Status == SessionStatus.Completed);
        var missed = inRange.Count(s => s.Status == SessionStatus.Missed);
        var cancelled = inRange.Count(s => s.Status == SessionStatus.Cancelled);

        // weight gain per completed session in range, against the previous completed session (any date)
        var completedOrdered = sessions
            .Where(s => s.Status == SessionStatus.Completed && s.SessionDate <= to)
            .OrderBy(s => s.SessionDate).ThenBy(s => s.Shift)
            .ToList();
        var gains = new List<decimal>();
        for (var i = 1; i < completedOrdered.Count; i++)
        {
            var current = completedOrdered[i];
            var previous = completedOrdered[i - 1];
            if (current.SessionDate < from) continue;
            if (current.PreWeightKg is decimal pre && previous.PostWeightKg is decimal post)
                gains.Add(pre - post);
        }

        var done = inRange.Where(s => s.Status == SessionStatus.Completed).ToList();

        var sb = new StringBuilder();
        sb.AppendLine(string.Create(inv, $"Dialysis summary {from:yyyy-MM-dd} to {to:yyyy-MM-dd}"));
        sb.AppendLine($"Sessions: {completed} completed, {missed} missed, {cancelled} cancelled.");
        sb.AppendLine(gains.Count == 0
            ? "Average interdialytic weight gain: not available."
            : string.Create(inv, $"Average interdialytic weight gain: {gains.Average():0.0} kg ({gains.Count} sessions)."));
        sb.AppendLine($"Average pre-dialysis BP: {AverageBp(done.Select(s => (s.PreBpSys, s.PreBpDia)))}.");
        sb.AppendLine($"Average post-dialysis BP: {AverageBp(done.Select(s => (s.PostBpSys, s.PostBpDia)))}.");
        sb.Append(dryWeightKg is decimal dw
            ? string.Create(inv, $"Dry weight: {dw:0.0} kg.")
            : "Dry weight: not available.");

        return sb.ToString();
    }

    private static string AverageBp(IEnumerable<(short? Sys, short? Dia)> readings)
    {
        var valid = readings.Where(r => r.Sys is not null && r.Dia is not null).ToList();
        if (valid.Count == 0) return "not available";
        var sys = Math.Round(valid.Average(r => (double)r.Sys!.Value), MidpointRounding.AwayFromZero);
        var dia = Math.Round(valid.Average(r => (double)r.Dia!.Value), MidpointRounding.AwayFromZero);
        return string.Create(CultureInfo.InvariantCulture, $"{sys:0}/{dia:0} mmHg");
    }
}
