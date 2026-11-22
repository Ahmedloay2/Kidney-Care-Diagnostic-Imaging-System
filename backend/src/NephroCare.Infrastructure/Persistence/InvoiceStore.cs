using System.Globalization;
using Microsoft.EntityFrameworkCore;
using NephroCare.Application.Interfaces;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Infrastructure.Persistence;

public class InvoiceStore(AppDbContext context) : IInvoiceStore
{
    // Any fixed number works; it only has to be the same for every invoice creation.
    private const long InvoiceCreationLockKey = 8_202_601;

    public async Task LockInvoiceCreationAsync(CancellationToken cancellationToken = default) =>
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"SELECT pg_advisory_xact_lock({InvoiceCreationLockKey})", cancellationToken);

    public async Task LockItemsAsync(IReadOnlyCollection<int> appointmentIds, IReadOnlyCollection<int> sessionIds,
        CancellationToken cancellationToken = default)
    {
        if (appointmentIds.Count > 0)
        {
            var ids = appointmentIds.ToArray();
            await context.Database.ExecuteSqlInterpolatedAsync(
                $"SELECT 1 FROM appointment WHERE id = ANY({ids}) FOR UPDATE", cancellationToken);
        }
        if (sessionIds.Count > 0)
        {
            var ids = sessionIds.ToArray();
            await context.Database.ExecuteSqlInterpolatedAsync(
                $"SELECT 1 FROM dialysis_session WHERE id = ANY({ids}) FOR UPDATE", cancellationToken);
        }
    }

    public async Task<string> NextInvoiceNumberAsync(int year, CancellationToken cancellationToken = default)
    {
        // Per-year numbering that restarts at 000001 each January and continues after seeded rows.
        var prefix = $"INV-{year:0000}-";
        var last = await context.Invoices
            .Where(i => i.InvoiceNumber.StartsWith(prefix))
            .OrderByDescending(i => i.InvoiceNumber)
            .Select(i => i.InvoiceNumber)
            .FirstOrDefaultAsync(cancellationToken);

        var next = last is null ? 1 : int.Parse(last[prefix.Length..], CultureInfo.InvariantCulture) + 1;
        return prefix + next.ToString("000000", CultureInfo.InvariantCulture);
    }

    public async Task<bool> TryPayAsync(Invoice invoice, PaymentMethod method, string reference, DateTime paidAtUtc,
        CancellationToken cancellationToken = default)
    {
        var paid = InvoiceStatus.Paid.ToString();
        var unpaid = InvoiceStatus.Unpaid.ToString();
        var methodName = method.ToString();                             // stored as text ("Cash", "MobileWallet", ...)
        var now = DateTime.UtcNow;
        var id = invoice.Id;

        var rows = await context.Database.ExecuteSqlInterpolatedAsync(
            $"""
             UPDATE invoice SET status = {paid}, payment_method = {methodName}, payment_reference = {reference},
                    paid_at = {paidAtUtc}, updated_at = {now}
             WHERE id = {id} AND status = {unpaid}
             """, cancellationToken);

        if (rows == 0) return false;
        await context.Entry(invoice).ReloadAsync(cancellationToken);
        return true;
    }

    public async Task<bool> TryCancelAsync(Invoice invoice, CancellationToken cancellationToken = default)
    {
        var cancelled = InvoiceStatus.Cancelled.ToString();
        var unpaid = InvoiceStatus.Unpaid.ToString();
        var now = DateTime.UtcNow;
        var id = invoice.Id;

        var rows = await context.Database.ExecuteSqlInterpolatedAsync(
            $"UPDATE invoice SET status = {cancelled}, updated_at = {now} WHERE id = {id} AND status = {unpaid}",
            cancellationToken);

        if (rows == 0) return false;
        await context.Entry(invoice).ReloadAsync(cancellationToken);
        return true;
    }
}
