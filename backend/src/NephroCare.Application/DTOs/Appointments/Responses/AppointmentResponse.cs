using NephroCare.Domain.Enums;

namespace NephroCare.Application.DTOs.Appointments;

public class AppointmentPatientResponse
{
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string NationalId { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
}

public class AppointmentDoctorResponse
{
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
}

public class AppointmentResponse
{
    public Guid Id { get; set; }
    public AppointmentPatientResponse Patient { get; set; } = null!;
    public AppointmentDoctorResponse Doctor { get; set; } = null!;
    public AppointmentType Type { get; set; }
    public DateTime ScheduledAt { get; set; }    // UTC
    public AppointmentStatus Status { get; set; }
    public string? StudyUid { get; set; }        // null until a CT study is linked
}