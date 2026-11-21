using Microsoft.EntityFrameworkCore;
using NephroCare.Application.Interfaces;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Infrastructure.Persistence;

public class ReportTransitions(AppDbContext context) : IReportTransitions
{
    public async Task<bool> TryTransitionAsync(MedicalReport report, ReportStatus[] from, ReportStatus to,
        DateTime? signedAtUtc = null, CancellationToken cancellationToken = default)
    {
        var fromNames = from.Select(s => s.ToString()).ToArray();      // status is stored as text ("Draft", "Signed", ...)
        var toName = to.ToString();
        var now = DateTime.UtcNow;                                     // raw SQL bypasses the UpdatedAt stamping
        var id = report.Id;

        var rows = signedAtUtc is DateTime signedAt
            ? await context.Database.ExecuteSqlInterpolatedAsync(
                $"UPDATE medical_report SET status = {toName}, signed_at = {signedAt}, updated_at = {now} WHERE id = {id} AND status = ANY({fromNames})",
                cancellationToken)
            : await context.Database.ExecuteSqlInterpolatedAsync(
                $"UPDATE medical_report SET status = {toName}, updated_at = {now} WHERE id = {id} AND status = ANY({fromNames})",
                cancellationToken);

        if (rows == 0) return false;

        await context.Entry(report).ReloadAsync(cancellationToken);    // keep the tracked entity in sync
        return true;
    }

    public async Task<bool> TryUpdateDraftImpressionAsync(MedicalReport report, string impression,
        CancellationToken cancellationToken = default)
    {
        var draft = ReportStatus.Draft.ToString();
        var now = DateTime.UtcNow;
        var id = report.Id;

        var rows = await context.Database.ExecuteSqlInterpolatedAsync(
            $"UPDATE medical_report SET impression = {impression}, updated_at = {now} WHERE id = {id} AND status = {draft}",
            cancellationToken);

        if (rows == 0) return false;

        await context.Entry(report).ReloadAsync(cancellationToken);
        return true;
    }
}
