using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NephroCare.Domain.Enums;

namespace NephroCare.Domain.Entities
{
    [Table("appointment")]
    public class Appointment
    {
        [Key]
        public int Id { get; set; }

        public Guid Guid { get; set; } = Guid.NewGuid();

        public int PatientId { get; set; }
        public int DoctorId { get; set; }

        public AppointmentType Type { get; set; }

        public DateTime ScheduledAt { get; set; }              // UTC

        public AppointmentStatus Status { get; set; } = AppointmentStatus.Booked;

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(PatientId))]
        public Patient Patient { get; set; } = null!;

        [ForeignKey(nameof(DoctorId))]
        public Staff Doctor { get; set; } = null!;

        public Examination? Examination { get; set; }
        public ImagingStudy? ImagingStudy { get; set; }
        public ICollection<InvoiceItem> InvoiceItems { get; set; } = [];
    }
}
