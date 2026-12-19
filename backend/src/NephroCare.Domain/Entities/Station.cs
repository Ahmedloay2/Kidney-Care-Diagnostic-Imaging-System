using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NephroCare.Domain.Enums;

namespace NephroCare.Domain.Entities
{
    [Table("station")]
    public class Station
    {
        [Key]
        public int Id { get; set; }

        [Required, MaxLength(10)]
        public string Code { get; set; } = "";

        [Required, MaxLength(40)]
        public string MachineSerial { get; set; } = "";

        public IsolationType Isolation { get; set; } = IsolationType.None;

        public StationStatus Status { get; set; } = StationStatus.Available;

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        public ICollection<DialysisSession> Sessions { get; set; } = [];
    }
}
