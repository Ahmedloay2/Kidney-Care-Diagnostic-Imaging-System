using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.DTOs.Users;

namespace NephroCare.Application.DTOs.Billing;

public class CreateServiceRequest
{
    [Required, StringLength(120)]
    public string Name { get; set; } = string.Empty;

    /// <summary>consultation, ct_read or dialysis.</summary>
    [Required, StringLength(16)]
    public string Category { get; set; } = string.Empty;

    [Required]
    public decimal? PriceEgp { get; set; }
}

public class PatchServiceRequest
{
    [StringLength(120)]
    public string? Name { get; set; }

    public decimal? PriceEgp { get; set; }

    /// <summary>Category cannot change; accepted by the binder only so the service can reject it with 422.</summary>
    public string? Category { get; set; }
}

public class CreateInvoiceRequest
{
    [Required]
    public Guid? PatientId { get; set; }

    [Required]
    public List<CreateInvoiceItemRequest>? Items { get; set; }
}

public class CreateInvoiceItemRequest
{
    /// <summary>Exactly one of appointment_id or session_id.</summary>
    public Guid? AppointmentId { get; set; }
    public Guid? SessionId { get; set; }

    [Required]
    public int? ServiceId { get; set; }

    [StringLength(8)]
    public string? Icd10Code { get; set; }
}

public class PayInvoiceRequest
{
    /// <summary>cash, card, insurance or mobile_wallet.</summary>
    [Required, StringLength(16)]
    public string PaymentMethod { get; set; } = string.Empty;
}

public class InvoiceListQuery : PagingQuery
{
    [FromQuery(Name = "patient")] public Guid? Patient { get; set; }
    [FromQuery(Name = "status")] public string? Status { get; set; }
    /// <summary>Issue date in the clinic time zone.</summary>
    [FromQuery(Name = "date")] public DateOnly? Date { get; set; }
}
