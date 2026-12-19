using NephroCare.Application.DTOs.Billing;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Mappers.Mappings;

public sealed class BillingMapper : IBillingMapper
{
    public ServiceResponse ToResponse(Service s) => new()
    {
        Id = s.Id,
        Name = s.Name,
        Category = s.Category,
        PriceEgp = s.PriceEgp
    };

    /// <summary>Load with Patient.User and Items (Service, Appointment, Session).</summary>
    public InvoiceResponse ToResponse(Invoice i) => new()
    {
        InvoiceNumber = i.InvoiceNumber,
        Patient = new InvoicePatientRef(i.Patient.User.Guid, i.Patient.FullName, i.Patient.NationalId),
        IssuedAt = i.IssuedAt,
        Status = i.Status,
        TotalEgp = i.TotalEgp,
        PaymentMethod = i.PaymentMethod,
        PaymentReference = i.PaymentReference,
        PaidAt = i.PaidAt,
        Items = i.Items.OrderBy(x => x.Id).Select(x => new InvoiceItemResponse
        {
            Id = x.Id,
            Service = new ServiceRef(x.Service.Id, x.Service.Name, x.Service.Category),
            Icd10Code = x.Icd10Code,
            AppointmentId = x.Appointment?.Guid,
            SessionId = x.Session?.Guid,
            Quantity = x.Quantity,
            UnitPriceEgp = x.UnitPriceEgp,
            AmountEgp = x.AmountEgp
        }).ToList()
    };

    /// <summary>The only service category a visit or session may be billed under.</summary>
    public ServiceCategory BillingCategory(Appointment a) =>
        a.Type == AppointmentType.CtRead ? ServiceCategory.CtRead : ServiceCategory.Consultation;
}
