using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace NephroCare.Domain.Entities
{
    [Table("refresh_token")]
    public class RefreshToken
    {
        [Key]
        public int Id { get; set; }

        public int UserId { get; set; }

        [Required, Column(TypeName = "char(64)")]
        public string TokenHash { get; set; } = "";            // SHA-256 hex

        public DateTime ExpiresAt { get; set; }
        public DateTime? RevokedAt { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(UserId))]
        public AppUser User { get; set; } = null!;
    }
}
