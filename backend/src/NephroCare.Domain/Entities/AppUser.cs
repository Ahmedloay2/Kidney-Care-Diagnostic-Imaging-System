using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NephroCare.Domain.Enums;

namespace NephroCare.Domain.Entities
{
    [Table("app_user")]
    public class AppUser
    {
        [Key]
        public int Id { get; set; }

        public Guid Guid { get; set; } = Guid.NewGuid();

        [Required, MaxLength(20)]
        public string Phone { get; set; } = "";               // canonical form, e.g. +201200032134

        [Required, MaxLength(255)]
        public string HashedPassword { get; set; } = "";

        public bool MustChangePassword { get; set; } = true;

        public Role Role { get; set; }                         // never changes after creation

        public bool IsActive { get; set; } = true;

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        public Staff? Staff { get; set; }
        public Patient? Patient { get; set; }
        public ICollection<RefreshToken> RefreshTokens { get; set; } = [];
        public ICollection<AuditLog> AuditLogs { get; set; } = [];
    }
}
