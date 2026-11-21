using NephroCare.Domain.Entities;

namespace NephroCare.Application.Interfaces.IServices;

public sealed record GenerationResult(List<DialysisSession> Created, List<DateOnly> Unplaced);

/// <summary>Session generation, make-up placement and bulk cancel. Changes are tracked, the caller saves.</summary>
public interface IDialysisScheduler
{
    /// <summary>Adds the missing sessions for the next days. Needs plan.Patient loaded.</summary>
    Task<GenerationResult> GenerateAsync(DialysisPlan plan, CancellationToken ct = default);

    /// <summary>Dates that would stay without a session right now (computed live).</summary>
    Task<List<DateOnly>> GetUnplacedDatesAsync(DialysisPlan plan, CancellationToken ct = default);

    /// <summary>One extra session on that date, or null when no free matching station exists.</summary>
    Task<DialysisSession?> TryPlaceAsync(DialysisPlan plan, DateOnly date, CancellationToken ct = default);

    /// <summary>Cancels future scheduled sessions (shift not started). Returns how many.</summary>
    Task<int> CancelFutureAsync(DialysisPlan plan, string reason, CancellationToken ct = default);

    /// <summary>After a pattern or shift change: cancel dates that left the pattern, re-shift the others in place.</summary>
    Task ReplanFutureAsync(DialysisPlan plan, CancellationToken ct = default);
}