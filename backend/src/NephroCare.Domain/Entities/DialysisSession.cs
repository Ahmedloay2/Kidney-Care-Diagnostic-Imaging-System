using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NephroCare.Domain.Enums;

namespace NephroCare.Domain.Entities
{
    [Table("dialysis_session")]
    public class DialysisSession
    {
        [Key]
        public int Id { get; set; }

        public Guid Guid { get; set; } = Guid.NewGuid();

        public int PlanId { get; set; }
        public int StationId { get; set; }
        public int? NurseId { get; set; }

        public DateOnly SessionDate { get; set; }

        public Shift Shift { get; set; }

        public SessionStatus Status { get; set; } = SessionStatus.Scheduled;

        [Column(TypeName = "numeric(5,1)")]
        public decimal? PreWeightKg { get; set; }

        [Column(TypeName = "numeric(5,1)")]
        public decimal? PostWeightKg { get; set; }

        public short? PreBpSys { get; set; }
        public short? PreBpDia { get; set; }
        public short? PostBpSys { get; set; }
        public short? PostBpDia { get; set; }

        [Column(TypeName = "text")]
        public string? MissedReason { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(PlanId))]
        public DialysisPlan Plan { get; set; } = null!;

        [ForeignKey(nameof(StationId))]
        public Station Station { get; set; } = null!;

        [ForeignKey(nameof(NurseId))]
        public Staff? Nurse { get; set; }

        public ICollection<InvoiceItem> InvoiceItems { get; set; } = [];
    }
}
