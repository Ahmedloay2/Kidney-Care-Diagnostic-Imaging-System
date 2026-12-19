using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NephroCare.Domain.Enums;

namespace NephroCare.Domain.Entities
{
    [Table("dialysis_plan")]
    public class DialysisPlan
    {
        [Key]
        public int Id { get; set; }

        public Guid Guid { get; set; } = Guid.NewGuid();

        public int PatientId { get; set; }
        public int DoctorId { get; set; }

        public DayPattern DayPattern { get; set; }

        public Shift Shift { get; set; }

        public short DurationMin { get; set; }

        public int TargetUfMl { get; set; }

        [Column(TypeName = "numeric(4,1)")]
        public decimal DryWeightKg { get; set; }

        public DateOnly StartDate { get; set; }
        public DateOnly? EndDate { get; set; }

        public PlanStatus Status { get; set; } = PlanStatus.Active;

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(PatientId))]
        public Patient Patient { get; set; } = null!;

        [ForeignKey(nameof(DoctorId))]
        public Staff Doctor { get; set; } = null!;

        public ICollection<DialysisSession> Sessions { get; set; } = [];
    }
}
