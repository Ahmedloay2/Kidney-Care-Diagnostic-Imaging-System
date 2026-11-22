using NephroCare.Domain.Enums;

namespace NephroCare.Application.DTOs.Billing;

public class ServiceResponse
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public ServiceCategory Category { get; set; }
    public decimal PriceEgp { get; set; }
}

public record ServiceRef(int Id, string Name, ServiceCategory Category);

public record InvoicePatientRef(Guid UserId, string FullName, string NationalId);

public class InvoiceItemResponse
{
    public int Id { get; set; }
    public ServiceRef Service { get; set; } = null!;
    public string Icd10Code { get; set; } = string.Empty;
    public Guid? AppointmentId { get; set; }
    public Guid? SessionId { get; set; }
    public short Quantity { get; set; }
    public decimal UnitPriceEgp { get; set; }
    public decimal AmountEgp { get; set; }
}

public class InvoiceResponse
{
    public string InvoiceNumber { get; set; } = string.Empty;
    public InvoicePatientRef Patient { get; set; } = null!;
    public DateTime IssuedAt { get; set; }
    public InvoiceStatus Status { get; set; }
    public decimal TotalEgp { get; set; }
    public PaymentMethod? PaymentMethod { get; set; }
    public string? PaymentReference { get; set; }
    public DateTime? PaidAt { get; set; }
    public List<InvoiceItemResponse> Items { get; set; } = [];
}

/// <summary>A completed visit or session that is not on an unpaid or paid invoice (BIL-02).</summary>
public class UnbilledItemResponse
{
    public Guid? AppointmentId { get; set; }
    public Guid? SessionId { get; set; }

    /// <summary>The service category a line for this item must use.</summary>
    public ServiceCategory Category { get; set; }

    /// <summary>Visit time (appointments) or session date at midnight UTC (sessions).</summary>
    public DateTime Date { get; set; }
    public string Description { get; set; } = string.Empty;

    /// <summary>Consultations: the examination's code (fixed). Dialysis: N18.6 (suggested). CT reads: null (chosen).</summary>
    public string? Icd10Code { get; set; }
    public bool Icd10Locked { get; set; }

    /// <summary>Pre-selected when the category has exactly one service.</summary>
    public int? SuggestedServiceId { get; set; }
}
