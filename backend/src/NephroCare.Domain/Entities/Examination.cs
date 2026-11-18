using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace NephroCare.Domain.Entities
{
    [Table("examination")]
    public class Examination
    {
        [Key]
        public int Id { get; set; }

        public int AppointmentId { get; set; }

        [Required, Column(TypeName = "text")]
        public string Findings { get; set; } = "";

        [Required, MaxLength(8)]
        public string Icd10Code { get; set; } = "";

        public DateTime ExaminedAt { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(AppointmentId))]
        public Appointment Appointment { get; set; } = null!;

        [ForeignKey(nameof(Icd10Code))]
        public Icd10Code Diagnosis { get; set; } = null!;

        public ICollection<Prescription> Prescriptions { get; set; } = [];
        public ICollection<MedicalReport> Reports { get; set; } = [];
    }
}
