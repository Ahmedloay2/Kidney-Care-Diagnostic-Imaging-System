using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Interfaces;

/// <summary>Database-level pieces of billing: locks, numbering and guarded status changes.</summary>
public interface IInvoiceStore
{
    /// <summary>
    /// Serializes invoice creation until the current transaction ends, so the idempotency check,
    /// the "already billed" check and the invoice number cannot race.
    /// </summary>
    Task LockInvoiceCreationAsync(CancellationToken cancellationToken = default);

    /// <summary>Locks the selected appointment and session rows (SELECT ... FOR UPDATE) for this transaction.</summary>
    Task LockItemsAsync(IReadOnlyCollection<int> appointmentIds, IReadOnlyCollection<int> sessionIds,
        CancellationToken cancellationToken = default);

    /// <summary>Next number for the year, INV-2026-000001 style. Call while holding the creation lock.</summary>
    Task<string> NextInvoiceNumberAsync(int year, CancellationToken cancellationToken = default);

    /// <summary>unpaid → paid with method, reference and time. False when it is no longer unpaid.</summary>
    Task<bool> TryPayAsync(Invoice invoice, PaymentMethod method, string reference, DateTime paidAtUtc,
        CancellationToken cancellationToken = default);

    /// <summary>unpaid → cancelled. False when it is no longer unpaid.</summary>
    Task<bool> TryCancelAsync(Invoice invoice, CancellationToken cancellationToken = default);
}
