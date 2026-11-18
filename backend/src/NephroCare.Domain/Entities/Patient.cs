using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NephroCare.Domain.Enums;

namespace NephroCare.Domain.Entities
{
    [Table("patient")]
    public class Patient
    {
        [Key]
        public int Id { get; set; }

        public int UserId { get; set; }

        [Required, Column(TypeName = "char(14)")]
        public string NationalId { get; set; } = "";           // immutable

        [Required, MaxLength(120)]
        public string FullName { get; set; } = "";

        public DateOnly DateOfBirth { get; set; }              // derived from the national ID

        public Gender Gender { get; set; }                     // derived from the national ID

        public VascularAccess? VascularAccess { get; set; }

        public InfectionStatus InfectionStatus { get; set; } = InfectionStatus.Unknown;

        [MaxLength(80)]
        public string? InsuranceProvider { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(UserId))]
        public AppUser User { get; set; } = null!;

        public ICollection<Prescription> Prescriptions { get; set; } = [];
        public ICollection<Appointment> Appointments { get; set; } = [];
        public ICollection<DialysisPlan> DialysisPlans { get; set; } = [];
        public ICollection<ImagingStudy> ImagingStudies { get; set; } = [];
        public ICollection<MedicalReport> Reports { get; set; } = [];
        public ICollection<Invoice> Invoices { get; set; } = [];
        public ICollection<Hl7Message> Hl7Messages { get; set; } = [];
    }
}
