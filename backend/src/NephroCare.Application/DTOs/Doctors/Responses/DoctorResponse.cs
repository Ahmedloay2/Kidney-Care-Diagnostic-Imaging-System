namespace NephroCare.Application.DTOs.Doctors;

public class DoctorResponse
{
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
}