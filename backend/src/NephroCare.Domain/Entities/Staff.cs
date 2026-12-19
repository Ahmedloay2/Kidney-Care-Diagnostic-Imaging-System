using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using NephroCare.Domain.Enums;

namespace NephroCare.Domain.Entities
{
    [Table("staff")]
    public class Staff
    {
        [Key]
        public int Id { get; set; }

        public int UserId { get; set; }

        [Required, MaxLength(120)]
        public string FullName { get; set; } = "";

        public StaffType StaffType { get; set; }               // always equals the user's role

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        [ForeignKey(nameof(UserId))]
        public AppUser User { get; set; } = null!;

        public ICollection<Appointment> DoctorAppointments { get; set; } = [];
        public ICollection<Prescription> Prescriptions { get; set; } = [];
        public ICollection<DialysisPlan> DialysisPlans { get; set; } = [];
        public ICollection<DialysisSession> NurseSessions { get; set; } = [];
        public ICollection<MedicalReport> AuthoredReports { get; set; } = [];
        public ICollection<CdssResult> ReviewedResults { get; set; } = [];
    }
}
