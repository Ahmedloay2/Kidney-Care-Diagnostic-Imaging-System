using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using NephroCare.Application.DTOs.Billing;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services;

public class InvoicesService(
    IRepository<Invoice> invoices,
    IRepository<InvoiceItem> invoiceItems,
    IRepository<Patient> patients,
    IRepository<Appointment> appointments,
    IRepository<DialysisSession> sessions,
    IRepository<Service> services,
    IRepository<Icd10Code> icdCodes,
    IRepository<AppUser> users,
    IInvoiceStore store,
    IPdfRenderer pdfRenderer,
    IClock clock,
    IUnitOfWork unitOfWork,
    ICurrentUserService currentUser,
    IAuditService audit,
    IBillingMapper billingMapper) : IInvoicesService
{
    private const string DialysisSuggestedIcd10 = "N18.6";
    private const string MethodError = "Payment method must be cash, card, insurance or mobile_wallet.";

    private static readonly Func<IQueryable<Invoice>, IIncludableQueryable<Invoice, object>> Full =
        q => q.Include(i => i.Patient).ThenInclude(p => p.User)
              .Include(i => i.Items).ThenInclude(x => x.Service)
              .Include(i => i.Items).ThenInclude(x => x.Appointment!)
              .Include(i => i.Items).ThenInclude(x => x.Session!);

    // ------------------------------------------------------------------ unbilled items (BIL-02)

    public async Task<List<UnbilledItemResponse>> GetUnbilledItemsAsync(Guid patientUserId, CancellationToken ct = default)
    {
        var patient = await patients.GetByAsync(p => p.User.Guid == patientUserId, ct)
            ?? throw new NotFoundException("Patient not found.");

        // "billed" = on an unpaid or paid invoice; a cancelled invoice releases its items
        var visits = await appointments.GetAllAsync(
            a => a.PatientId == patient.Id && a.Status == AppointmentStatus.Completed
                 && !a.InvoiceItems.Any(ii => ii.Invoice.Status != InvoiceStatus.Cancelled),
            q => q.Include(a => a.Examination!), ct);
        var treatments = await sessions.GetAllAsync(
            s => s.Plan.PatientId == patient.Id && s.Status == SessionStatus.Completed
                 && !s.InvoiceItems.Any(ii => ii.Invoice.Status != InvoiceStatus.Cancelled),
            cancellationToken: ct);

        var byCategory = (await services.GetAllAsync(cancellationToken: ct))
            .GroupBy(s => s.Category).ToDictionary(g => g.Key, g => g.ToList());
        int? Suggested(ServiceCategory c) =>
            byCategory.TryGetValue(c, out var list) && list.Count == 1 ? list[0].Id : null;

        var items = visits.Select(a =>
        {
            var category = billingMapper.BillingCategory(a);
            var code = category == ServiceCategory.Consultation ? a.Examination?.Icd10Code : null;
            return new UnbilledItemResponse
            {
                AppointmentId = a.Guid,
                Category = category,
                Date = a.ScheduledAt,
                Description = category == ServiceCategory.CtRead ? "CT read" : "Consultation",
                Icd10Code = code,
                Icd10Locked = code is not null,
                SuggestedServiceId = Suggested(category)
            };
        }).Concat(treatments.Select(s => new UnbilledItemResponse
        {
            SessionId = s.Guid,
            Category = ServiceCategory.Dialysis,
            Date = s.SessionDate.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc),
            Description = $"Hemodialysis session ({s.Shift.ToString().ToLowerInvariant()})",
            Icd10Code = DialysisSuggestedIcd10,
            Icd10Locked = false,
            SuggestedServiceId = Suggested(ServiceCategory.Dialysis)
        }));

        return items.OrderBy(i => i.Date).ToList();
    }

    // ------------------------------------------------------------------ create (BIL-03)

    public async Task<(InvoiceResponse Invoice, bool Created)> CreateAsync(
        string? idempotencyKey, CreateInvoiceRequest request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(idempotencyKey))
            throw new ValidationException("Idempotency-Key", "The Idempotency-Key header is required.");
        if (!Guid.TryParse(idempotencyKey.Trim(), out var key))
            throw new ValidationException("Idempotency-Key", "The Idempotency-Key header must be a UUID.");

        var lines = ValidateShape(request);
        var actorId = await GetCurrentUserIdAsync(ct);

        Invoice? result = null;
        var created = false;

        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            // one invoice creation at a time: the key check, the "already billed" check and the number cannot race
            await store.LockInvoiceCreationAsync(ct);

            var previous = await invoices.GetByAsync(i => i.IdempotencyKey == key, Full, ct);
            if (previous is not null)
            {
                if (!SameRequest(previous, request.PatientId!.Value, lines))
                    throw new ConflictException("This Idempotency-Key was already used for a different request.");
                result = previous;                                     // retry or double click: same invoice
                return;
            }

            var patient = await patients.GetByAsync(p => p.User.Guid == request.PatientId, q => q.Include(p => p.User), ct)
                ?? throw new NotFoundException("Patient not found.");

            // resolve the items
            var apptGuids = lines.Where(l => l.AppointmentId is not null).Select(l => l.AppointmentId!.Value).ToList();
            var sessGuids = lines.Where(l => l.SessionId is not null).Select(l => l.SessionId!.Value).ToList();
            var visits = apptGuids.Count == 0 ? []
                : await appointments.GetAllAsync(a => apptGuids.Contains(a.Guid), q => q.Include(a => a.Examination!), ct);
            var treatments = sessGuids.Count == 0 ? []
                : await sessions.GetAllAsync(s => sessGuids.Contains(s.Guid), q => q.Include(s => s.Plan), ct);

            var missing = apptGuids.Except(visits.Select(a => a.Guid)).Select(g => $"appointment {g}")
                .Concat(sessGuids.Except(treatments.Select(s => s.Guid)).Select(g => $"session {g}")).ToList();
            if (missing.Count > 0) throw new NotFoundException($"Item not found: {string.Join(", ", missing)}.");

            // lock the selected rows, then check they are free
            await store.LockItemsAsync(visits.Select(a => a.Id).ToList(), treatments.Select(s => s.Id).ToList(), ct);

            var apptIds = visits.Select(a => a.Id).ToList();
            var sessIds = treatments.Select(s => s.Id).ToList();
            var taken = await invoiceItems.GetAllAsync(
                ii => ii.Invoice.Status != InvoiceStatus.Cancelled
                      && ((ii.AppointmentId != null && apptIds.Contains(ii.AppointmentId.Value))
                          || (ii.SessionId != null && sessIds.Contains(ii.SessionId.Value))),
                q => q.Include(ii => ii.Invoice), ct);
            if (taken.Count > 0)
                throw new ConflictException("Some items are already on an unpaid or paid invoice.",
                    taken.Select(t => $"{(t.AppointmentId is not null ? "appointment " + visits.First(a => a.Id == t.AppointmentId).Guid : "session " + treatments.First(s => s.Id == t.SessionId).Guid)} is on {t.Invoice.InvoiceNumber}"));

            // build the lines: matching category, price snapshot, valid ICD-10
            var serviceIds = lines.Select(l => l.ServiceId).Distinct().ToList();
            var priceList = (await services.GetAllAsync(s => serviceIds.Contains(s.Id), cancellationToken: ct))
                .ToDictionary(s => s.Id);
            var codes = lines.Select(l => l.Icd10Code).Where(c => c is not null).Distinct().ToList();
            var knownCodes = (await icdCodes.GetAllAsync(c => codes.Contains(c.Code), cancellationToken: ct))
                .Select(c => c.Code).ToHashSet();

            var errors = new Dictionary<string, string[]>();
            var invoice = new Invoice
            {
                PatientId = patient.Id,
                Patient = patient,
                IdempotencyKey = key,
                Status = InvoiceStatus.Unpaid,
                IssuedAt = clock.UtcNow
            };

            for (var i = 0; i < lines.Count; i++)
            {
                var line = lines[i];
                var at = $"items[{i}]";
                ServiceCategory expected;
                string? fixedCode = null;
                var item = new InvoiceItem { ServiceId = line.ServiceId, Quantity = 1 };

                if (line.AppointmentId is Guid ag)
                {
                    var a = visits.First(v => v.Guid == ag);
                    if (a.PatientId != patient.Id) { errors[at] = ["The appointment belongs to another patient."]; continue; }
                    if (a.Status != AppointmentStatus.Completed) { errors[at] = ["Only a completed appointment can be billed."]; continue; }
                    expected = billingMapper.BillingCategory(a);
                    if (expected == ServiceCategory.Consultation) fixedCode = a.Examination?.Icd10Code;
                    item.AppointmentId = a.Id;
                    item.Appointment = a;
                }
                else
                {
                    var s = treatments.First(t => t.Guid == line.SessionId);
                    if (s.Plan.PatientId != patient.Id) { errors[at] = ["The session belongs to another patient."]; continue; }
                    if (s.Status != SessionStatus.Completed) { errors[at] = ["Only a completed session can be billed."]; continue; }
                    expected = ServiceCategory.Dialysis;
                    item.SessionId = s.Id;
                    item.Session = s;
                }

                if (!priceList.TryGetValue(line.ServiceId, out var service))
                { errors[$"{at}.service_id"] = ["Service not found."]; continue; }
                if (service.Category != expected)
                { errors[$"{at}.service_id"] = [$"This item must be billed with a {expected.ToString().ToLowerInvariant()} service."]; continue; }

                // ICD-10: required and known; for a consultation it is the examination's diagnosis
                var code = line.Icd10Code ?? fixedCode;
                if (code is null) { errors[$"{at}.icd10_code"] = ["ICD-10 code is required."]; continue; }
                if (fixedCode is not null && code != fixedCode)
                { errors[$"{at}.icd10_code"] = [$"A consultation is billed with its examination diagnosis ({fixedCode})."]; continue; }
                if (code != fixedCode && !knownCodes.Contains(code))
                { errors[$"{at}.icd10_code"] = ["Unknown ICD-10 code."]; continue; }

                item.Icd10Code = code;
                item.Service = service;
                item.UnitPriceEgp = service.PriceEgp;                  // snapshot: later price changes never alter it
                item.AmountEgp = item.Quantity * item.UnitPriceEgp;
                invoice.Items.Add(item);
            }
            if (errors.Count > 0) throw new ValidationException(errors);

            invoice.TotalEgp = invoice.Items.Sum(x => x.AmountEgp);  // computed on the server
            invoice.InvoiceNumber = await store.NextInvoiceNumberAsync(clock.LocalNow.Year, ct);

            await invoices.AddAsync(invoice, ct);
            await unitOfWork.SaveChangesAsync(ct);
            await audit.LogAsync(actorId, "invoice_create", "invoice", invoice.Id,
                new { invoice_number = invoice.InvoiceNumber, total_egp = invoice.TotalEgp, lines = invoice.Items.Count }, ct);
            await unitOfWork.SaveChangesAsync(ct);

            result = invoice;
            created = true;
        }, ct);

        return (billingMapper.ToResponse(result!), created);
    }

    // ------------------------------------------------------------------ read (BIL-06)

    public async Task<PagedResult<InvoiceResponse>> ListAsync(InvoiceListQuery query, CancellationToken ct = default)
    {
        InvoiceStatus? status = null;
        if (!string.IsNullOrWhiteSpace(query.Status))
        {
            if (!TryParseEnum<InvoiceStatus>(query.Status, out var s))
                throw new ValidationException("status", "Status must be unpaid, paid or cancelled.");
            status = s;
        }

        DateTime? from = null, to = null;
        if (query.Date is DateOnly d)                                  // the clinic day, in UTC
        {
            from = clock.ToUtc(d.ToDateTime(TimeOnly.MinValue));
            to = clock.ToUtc(d.AddDays(1).ToDateTime(TimeOnly.MinValue));
        }
        var patient = query.Patient;

        var (items, total) = await invoices.GetPageAsync(
            i => (patient == null || i.Patient.User.Guid == patient)
                 && (status == null || i.Status == status)
                 && (from == null || (i.IssuedAt >= from && i.IssuedAt < to)),
            q => q.OrderByDescending(i => i.IssuedAt).ThenByDescending(i => i.Id),
            query.Page, query.PageSize, Full, ct);

        return new PagedResult<InvoiceResponse>(items.Select(billingMapper.ToResponse).ToList(), total);
    }

    public async Task<InvoiceResponse> GetAsync(string invoiceNumber, CancellationToken ct = default) =>
        billingMapper.ToResponse(await LoadVisibleAsync(invoiceNumber, ct));

    // ------------------------------------------------------------------ pay (BIL-04) / cancel (BIL-05)

    public async Task<InvoiceResponse> PayAsync(string invoiceNumber, PayInvoiceRequest request, CancellationToken ct = default)
    {
        if (!TryParseEnum<PaymentMethod>(request.PaymentMethod?.Replace("_", ""), out var method))
            throw new ValidationException("payment_method", MethodError);

        var invoice = await LoadAsync(invoiceNumber, ct);
        if (invoice.Status != InvoiceStatus.Unpaid)
            throw new ConflictException($"The invoice is {invoice.Status.ToString().ToLowerInvariant()}; only an unpaid invoice can be paid.");

        var paidAt = clock.UtcNow;
        var reference = $"PAY-{clock.LocalNow:yyyyMMdd}-{RandomNumberGenerator.GetHexString(8)}";
        var actorId = await GetCurrentUserIdAsync(ct);

        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            if (!await store.TryPayAsync(invoice, method, reference, paidAt, ct))   // second payment loses here
                throw new ConflictException("The invoice is no longer unpaid. Reload and try again.");
            await audit.LogAsync(actorId, "invoice_pay", "invoice", invoice.Id,
                new { invoice_number = invoice.InvoiceNumber, method = method.ToString(), reference }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return billingMapper.ToResponse(invoice);
    }

    public async Task<InvoiceResponse> CancelAsync(string invoiceNumber, CancellationToken ct = default)
    {
        var invoice = await LoadAsync(invoiceNumber, ct);
        if (invoice.Status != InvoiceStatus.Unpaid)
            throw new ConflictException($"The invoice is {invoice.Status.ToString().ToLowerInvariant()}; only an unpaid invoice can be cancelled.");

        var actorId = await GetCurrentUserIdAsync(ct);
        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            if (!await store.TryCancelAsync(invoice, ct))             // its items become unbilled again
                throw new ConflictException("The invoice is no longer unpaid. Reload and try again.");
            await audit.LogAsync(actorId, "invoice_cancel", "invoice", invoice.Id,
                new { invoice_number = invoice.InvoiceNumber }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return billingMapper.ToResponse(invoice);
    }

    // ------------------------------------------------------------------ pdf (BIL-07)

    public async Task<(byte[] Content, string FileName)> GetPdfAsync(string invoiceNumber, CancellationToken ct = default)
    {
        var invoice = await LoadVisibleAsync(invoiceNumber, ct);
        return (pdfRenderer.RenderInvoice(billingMapper.ToResponse(invoice)), $"{invoice.InvoiceNumber}.pdf");
    }

    // ------------------------------------------------------------------ helpers

    private sealed record Line(Guid? AppointmentId, Guid? SessionId, int ServiceId, string? Icd10Code);

    /// <summary>Shape checks that need no database: items present, one source each, no duplicates.</summary>
    private static List<Line> ValidateShape(CreateInvoiceRequest request)
    {
        var items = request.Items ?? [];
        if (items.Count == 0) throw new ValidationException("items", "At least one item is required.");

        var errors = new Dictionary<string, string[]>();
        var lines = new List<Line>();
        for (var i = 0; i < items.Count; i++)
        {
            var it = items[i];
            if ((it.AppointmentId is null) == (it.SessionId is null))
            { errors[$"items[{i}]"] = ["Each item needs exactly one of appointment_id or session_id."]; continue; }
            if (it.ServiceId is null) { errors[$"items[{i}].service_id"] = ["service_id is required."]; continue; }
            var code = string.IsNullOrWhiteSpace(it.Icd10Code) ? null : it.Icd10Code.Trim().ToUpperInvariant();
            lines.Add(new Line(it.AppointmentId, it.SessionId, it.ServiceId.Value, code));
        }
        if (errors.Count > 0) throw new ValidationException(errors);

        var duplicates = lines.GroupBy(l => (l.AppointmentId, l.SessionId)).Where(g => g.Count() > 1).ToList();
        if (duplicates.Count > 0) throw new ValidationException("items", "The same visit or session appears more than once.");
        return lines;
    }

    /// <summary>
    /// Whether a replayed request asks for the same invoice: same patient and the same visits/sessions with
    /// the same services. An omitted ICD-10 code matches the code that was used (consultations fill it in).
    /// </summary>
    private static bool SameRequest(Invoice previous, Guid patient, List<Line> lines)
    {
        if (previous.Patient.User.Guid != patient || previous.Items.Count != lines.Count) return false;
        return lines.All(l =>
        {
            var stored = previous.Items.FirstOrDefault(x =>
                (l.AppointmentId is not null && x.Appointment?.Guid == l.AppointmentId)
                || (l.SessionId is not null && x.Session?.Guid == l.SessionId));
            return stored is not null && stored.ServiceId == l.ServiceId
                   && (l.Icd10Code is null || l.Icd10Code == stored.Icd10Code);
        });
    }

    private async Task<Invoice> LoadAsync(string invoiceNumber, CancellationToken ct)
    {
        var number = invoiceNumber.Trim().ToUpperInvariant();
        return await invoices.GetByAsync(i => i.InvoiceNumber == number, Full, ct)
            ?? throw new NotFoundException("Invoice not found.");
    }

    /// <summary>Staff see every invoice; a patient only their own (anything else is 404).</summary>
    private async Task<Invoice> LoadVisibleAsync(string invoiceNumber, CancellationToken ct)
    {
        var invoice = await LoadAsync(invoiceNumber, ct);
        if (string.Equals(currentUser.Role, nameof(Role.Patient), StringComparison.OrdinalIgnoreCase)
            && invoice.Patient.User.Guid != currentUser.UserGuid)
            throw new NotFoundException("Invoice not found.");
        return invoice;
    }

    private async Task<int> GetCurrentUserIdAsync(CancellationToken ct)
    {
        var guid = currentUser.UserGuid;
        var user = await users.GetByAsync(u => u.Guid == guid, ct)
            ?? throw new UnauthorizedException("Account not found or deactivated.");
        return user.Id;
    }

    private static bool TryParseEnum<T>(string? value, out T result) where T : struct, Enum
    {
        result = default;
        var name = Enum.GetNames<T>().FirstOrDefault(n =>
            string.Equals(n, value?.Trim(), StringComparison.OrdinalIgnoreCase));      // names only, "1" is rejected
        return name is not null && Enum.TryParse(name, out result);
    }
}
