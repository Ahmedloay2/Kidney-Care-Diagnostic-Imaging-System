using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NephroCare.Domain.Enums;

namespace NephroCare.Domain.Entities
{
    [Table("hl7_message")]
    public class Hl7Message
    {
        [Key]
        public long Id { get; set; }

        public int? PatientId { get; set; }

        [Required, MaxLength(40)]
        public string MessageControlId { get; set; } = "";     // MSH-10, unique

        [Required, MaxLength(10)]
        public string MessageType { get; set; } = "";          // ADT^A04, ORU^R01, SIU^S12 ...

        public Hl7Direction Direction { get; set; }

        public Hl7ProcessingStatus ProcessingStatus { get; set; }

        public Hl7AckCode? AckCode { get; set; }

        [Column(TypeName = "text")]
        public string? ErrorDetail { get; set; }

        [Required, Column(TypeName = "text")]
        public string RawPayload { get; set; } = "";

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(PatientId))]
        public Patient? Patient { get; set; }
    }
}
