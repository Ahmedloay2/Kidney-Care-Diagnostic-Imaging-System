namespace NephroCare.Application.DTOs.Prescriptions;

public class PrescriptionResponse
{
    public int Id { get; set; }
    public Guid PatientId { get; set; }          // patient's user uuid
    public Guid DoctorId { get; set; }           // doctor's user uuid
    public int? ExaminationId { get; set; }
    public string DrugName { get; set; } = string.Empty;
    public string Dose { get; set; } = string.Empty;
    public string Frequency { get; set; } = string.Empty;
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
}