using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NephroCare.Domain.Enums;

namespace NephroCare.Domain.Entities
{
    [Table("invoice")]
    public class Invoice
    {
        [Key]
        public int Id { get; set; }

        [Required, MaxLength(20)]
        public string InvoiceNumber { get; set; } = "";        // INV-2026-000001

        public int PatientId { get; set; }

        public DateTime IssuedAt { get; set; }

        [Column(TypeName = "numeric(10,2)")]
        public decimal TotalEgp { get; set; }

        public Guid IdempotencyKey { get; set; }

        public InvoiceStatus Status { get; set; } = InvoiceStatus.Unpaid;

        public PaymentMethod? PaymentMethod { get; set; }

        [MaxLength(40)]
        public string? PaymentReference { get; set; }

        public DateTime? PaidAt { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(PatientId))]
        public Patient Patient { get; set; } = null!;

        public ICollection<InvoiceItem> Items { get; set; } = [];
    }
}
