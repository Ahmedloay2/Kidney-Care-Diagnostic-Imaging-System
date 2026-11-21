using System.ComponentModel.DataAnnotations;

namespace NephroCare.Application.DTOs.Appointments;

public class RescheduleAppointmentRequest
{
    [Required] public DateTime? ScheduledAt { get; set; }    // ISO 8601 with offset, e.g. 2026-11-23T08:00:00Z
}