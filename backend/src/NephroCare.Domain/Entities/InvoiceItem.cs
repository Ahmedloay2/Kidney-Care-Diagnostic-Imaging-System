using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace NephroCare.Domain.Entities
{
    [Table("invoice_item")]
    public class InvoiceItem
    {
        [Key]
        public int Id { get; set; }

        public int InvoiceId { get; set; }
        public int ServiceId { get; set; }

        [Required, MaxLength(8)]
        public string Icd10Code { get; set; } = "";

        public int? AppointmentId { get; set; }                // exactly one of appointment or session
        public int? SessionId { get; set; }

        public short Quantity { get; set; } = 1;

        [Column(TypeName = "numeric(10,2)")]
        public decimal UnitPriceEgp { get; set; }              // price snapshot at billing time

        [Column(TypeName = "numeric(10,2)")]
        public decimal AmountEgp { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(InvoiceId))]
        public Invoice Invoice { get; set; } = null!;

        [ForeignKey(nameof(ServiceId))]
        public Service Service { get; set; } = null!;

        [ForeignKey(nameof(Icd10Code))]
        public Icd10Code Diagnosis { get; set; } = null!;

        [ForeignKey(nameof(AppointmentId))]
        public Appointment? Appointment { get; set; }

        [ForeignKey(nameof(SessionId))]
        public DialysisSession? Session { get; set; }
    }
}
