using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace NephroCare.Domain.Entities
{
    /// <summary>Lookup table with a natural key (no surrogate id).</summary>
    [Table("icd10_code")]
    public class Icd10Code
    {
        [Key, DatabaseGenerated(DatabaseGeneratedOption.None), MaxLength(8)]
        public string Code { get; set; } = "";                 // e.g. N18.6

        [Required, MaxLength(255)]
        public string Description { get; set; } = "";

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }
}
