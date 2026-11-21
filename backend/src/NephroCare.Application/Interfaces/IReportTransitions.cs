using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Interfaces;

public interface IReportTransitions
{
    /// <summary>
    /// Moves the report to <paramref name="to"/> only if its status in the database is still one of
    /// <paramref name="from"/>. Returns false when someone else changed it first (nothing is written).
    /// Sets signed_at when <paramref name="signedAtUtc"/> is given. Runs inside the caller's transaction
    /// and refreshes the entity on success.
    /// </summary>
    Task<bool> TryTransitionAsync(MedicalReport report, ReportStatus[] from, ReportStatus to,
        DateTime? signedAtUtc = null, CancellationToken cancellationToken = default);

    /// <summary>
    /// Replaces the impression only while the report is still a draft, so an edit cannot land on a
    /// report that was signed or voided in the meantime. Returns false when it is no longer a draft.
    /// </summary>
    Task<bool> TryUpdateDraftImpressionAsync(MedicalReport report, string impression,
        CancellationToken cancellationToken = default);
}
