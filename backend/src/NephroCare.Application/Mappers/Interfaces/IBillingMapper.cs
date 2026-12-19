using NephroCare.Application.DTOs.Billing;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Mappers.Interfaces;

public interface IBillingMapper
{
    ServiceResponse ToResponse(Service service);
    InvoiceResponse ToResponse(Invoice invoice);
    ServiceCategory BillingCategory(Appointment appointment);
}
