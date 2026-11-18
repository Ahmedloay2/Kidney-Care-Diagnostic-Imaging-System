using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NephroCare.Domain.Enums;

namespace NephroCare.Domain.Entities
{
    [Table("cdss_result")]
    public class CdssResult
    {
        [Key]
        public int Id { get; set; }

        public int StudyId { get; set; }

        [Required, MaxLength(20)]
        public string ModelVersion { get; set; } = "";

        public CdssStatus Status { get; set; } = CdssStatus.Running;

        [Column(TypeName = "text")]
        public string? Error { get; set; }

        public DateTime StartedAt { get; set; }
        public DateTime? FinishedAt { get; set; }

        [Column(TypeName = "numeric(10,2)")]
        public decimal? LeftKidneyVolumeMl { get; set; }

        [Column(TypeName = "numeric(10,2)")]
        public decimal? RightKidneyVolumeMl { get; set; }

        public bool? TumorDetected { get; set; }

        [Column(TypeName = "numeric(10,2)")]
        public decimal? TumorVolumeMl { get; set; }

        [Column(TypeName = "text")]
        public string? MaskPath { get; set; }                  // relative path on the shared masks volume

        public MaskFormat MaskFormat { get; set; } = MaskFormat.Nifti;

        public ReviewStatus ReviewStatus { get; set; } = ReviewStatus.Pending;

        public int? ReviewedBy { get; set; }                   // staff id
        public DateTime? ReviewedAt { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(StudyId))]
        public ImagingStudy Study { get; set; } = null!;

        [ForeignKey(nameof(ReviewedBy))]
        public Staff? Reviewer { get; set; }
    }
}
