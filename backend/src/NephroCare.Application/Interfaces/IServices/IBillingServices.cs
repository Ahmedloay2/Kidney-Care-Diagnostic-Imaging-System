using NephroCare.Application.DTOs.Billing;
using NephroCare.Application.DTOs.Users;

namespace NephroCare.Application.Interfaces.IServices;

/// <summary>Price list (BIL-01).</summary>
public interface IPriceListService
{
    Task<List<ServiceResponse>> ListAsync(CancellationToken ct = default);
    Task<ServiceResponse> CreateAsync(CreateServiceRequest request, CancellationToken ct = default);
    Task<ServiceResponse> PatchAsync(int serviceId, PatchServiceRequest request, CancellationToken ct = default);
}

/// <summary>Unbilled items, invoices and mock payment (BIL-02 to BIL-07).</summary>
public interface IInvoicesService
{
    Task<List<UnbilledItemResponse>> GetUnbilledItemsAsync(Guid patientUserId, CancellationToken ct = default);

    /// <summary>Created is false when the same key and request were already processed (the original is returned).</summary>
    Task<(InvoiceResponse Invoice, bool Created)> CreateAsync(string? idempotencyKey, CreateInvoiceRequest request,
        CancellationToken ct = default);

    Task<PagedResult<InvoiceResponse>> ListAsync(InvoiceListQuery query, CancellationToken ct = default);
    Task<InvoiceResponse> GetAsync(string invoiceNumber, CancellationToken ct = default);
    Task<InvoiceResponse> PayAsync(string invoiceNumber, PayInvoiceRequest request, CancellationToken ct = default);
    Task<InvoiceResponse> CancelAsync(string invoiceNumber, CancellationToken ct = default);
    Task<(byte[] Content, string FileName)> GetPdfAsync(string invoiceNumber, CancellationToken ct = default);
}
