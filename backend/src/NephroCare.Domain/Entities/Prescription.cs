using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace NephroCare.Domain.Entities
{
    [Table("prescription")]
    public class Prescription
    {
        [Key]
        public int Id { get; set; }

        public int PatientId { get; set; }
        public int DoctorId { get; set; }
        public int? ExaminationId { get; set; }

        [Required, MaxLength(120)]
        public string DrugName { get; set; } = "";

        [Required, MaxLength(40)]
        public string Dose { get; set; } = "";

        [Required, MaxLength(40)]
        public string Frequency { get; set; } = "";

        public DateOnly StartDate { get; set; }
        public DateOnly? EndDate { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(PatientId))]
        public Patient Patient { get; set; } = null!;

        [ForeignKey(nameof(DoctorId))]
        public Staff Doctor { get; set; } = null!;

        [ForeignKey(nameof(ExaminationId))]
        public Examination? Examination { get; set; }
    }
}
