using System.ComponentModel.DataAnnotations;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.DTOs.Appointments;

public class CreateAppointmentRequest
{
    [Required] public Guid? PatientId { get; set; }          // the patient's user uuid
    [Required] public Guid? DoctorId { get; set; }           // the doctor's user uuid
    [Required] public AppointmentType? Type { get; set; }    // "consultation" | "ct_read"
    [Required] public DateTime? ScheduledAt { get; set; }    // ISO 8601 with offset, e.g. 2026-11-22T07:00:00Z
}