namespace NephroCare.Application.DTOs.Examinations;

public class ExaminationResponse
{
    public int Id { get; set; }
    public Guid AppointmentId { get; set; }         // the appointment's public uuid
    public string Findings { get; set; } = string.Empty;
    public string Icd10Code { get; set; } = string.Empty;
    public DateTime ExaminedAt { get; set; }        // UTC
}