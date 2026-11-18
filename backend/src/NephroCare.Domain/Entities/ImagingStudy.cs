using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NephroCare.Domain.Enums;

namespace NephroCare.Domain.Entities
{
    /// <summary>A CT study held in Orthanc. The database keeps identifiers, not pixels.</summary>
    [Table("imaging_study")]
    public class ImagingStudy
    {
        [Key]
        public int Id { get; set; }

        public int PatientId { get; set; }
        public int AppointmentId { get; set; }                 // exactly one study per CT read appointment

        [Required, MaxLength(64)]
        public string StudyInstanceUid { get; set; } = "";     // DICOM UID, used in API URLs

        [Required, MaxLength(44)]
        public string OrthancId { get; set; } = "";

        public DateOnly StudyDate { get; set; }

        public StudyStatus Status { get; set; } = StudyStatus.Received;

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(PatientId))]
        public Patient Patient { get; set; } = null!;

        [ForeignKey(nameof(AppointmentId))]
        public Appointment Appointment { get; set; } = null!;

        public ICollection<CdssResult> CdssResults { get; set; } = [];
        public ICollection<MedicalReport> Reports { get; set; } = [];
    }
}
