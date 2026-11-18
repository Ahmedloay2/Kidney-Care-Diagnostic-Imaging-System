using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NephroCare.Domain.Enums;

namespace NephroCare.Domain.Entities
{
    [Table("service")]
    public class Service
    {
        [Key]
        public int Id { get; set; }

        [Required, MaxLength(120)]
        public string Name { get; set; } = "";

        public ServiceCategory Category { get; set; }

        [Column(TypeName = "numeric(10,2)")]
        public decimal PriceEgp { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        public ICollection<InvoiceItem> InvoiceItems { get; set; } = [];
    }
}
