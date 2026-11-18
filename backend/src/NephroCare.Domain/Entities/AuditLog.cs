using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace NephroCare.Domain.Entities
{
    [Table("audit_log")]
    public class AuditLog
    {
        [Key]
        public long Id { get; set; }

        public int? UserId { get; set; }                       // null for system actions

        [Required, MaxLength(20)]
        public string Action { get; set; } = "";

        [Required, MaxLength(40)]
        public string Entity { get; set; } = "";

        public int? EntityId { get; set; }

        [Column(TypeName = "jsonb")]
        public string? Details { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(UserId))]
        public AppUser? User { get; set; }
    }
}
