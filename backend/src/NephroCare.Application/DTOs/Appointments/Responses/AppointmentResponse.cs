using NephroCare.Domain.Enums;

namespace NephroCare.Application.DTOs.Appointments;

public class PersonRefResponse
{
    public Guid Id { get; set; }                 // user uuid
    public string FullName { get; set; } = string.Empty;
}

public class AppointmentResponse
{
    public Guid Id { get; set; }
    public PersonRefResponse Patient { get; set; } = null!;
    public PersonRefResponse Doctor { get; set; } = null!;
    public AppointmentType Type { get; set; }
    public DateTime ScheduledAt { get; set; }    // UTC
    public AppointmentStatus Status { get; set; }
}