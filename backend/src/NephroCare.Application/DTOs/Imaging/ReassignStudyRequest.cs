using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace NephroCare.Application.DTOs.Imaging;

public sealed class ReassignStudyRequest
{
    [Required]
    [JsonPropertyName("patient_id")]
    public Guid PatientId { get; set; }

    [Required]
    [JsonPropertyName("appointment_id")]
    public Guid AppointmentId { get; set; }
}