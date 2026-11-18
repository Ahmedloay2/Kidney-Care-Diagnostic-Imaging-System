using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NephroCare.Domain.Enums;

namespace NephroCare.Domain.Entities
{
    [Table("medical_report")]
    public class MedicalReport
    {
        [Key]
        public int Id { get; set; }

        public Guid Guid { get; set; } = Guid.NewGuid();

        public int PatientId { get; set; }
        public int AuthorId { get; set; }
        public int? StudyId { get; set; }                      // radiology reports
        public int? ExaminationId { get; set; }                // examination reports

        public ReportType Type { get; set; }

        [Required, Column(TypeName = "text")]
        public string Impression { get; set; } = "";

        public ReportStatus Status { get; set; } = ReportStatus.Draft;

        public DateTime? SignedAt { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(PatientId))]
        public Patient Patient { get; set; } = null!;

        [ForeignKey(nameof(AuthorId))]
        public Staff Author { get; set; } = null!;

        [ForeignKey(nameof(StudyId))]
        public ImagingStudy? Study { get; set; }

        [ForeignKey(nameof(ExaminationId))]
        public Examination? Examination { get; set; }
    }
}
