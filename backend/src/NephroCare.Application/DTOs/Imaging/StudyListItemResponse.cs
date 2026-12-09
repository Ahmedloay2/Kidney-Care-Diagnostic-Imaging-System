namespace NephroCare.Application.DTOs.Imaging;

public class StudyPatientDto
{
    public Guid UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string NationalId { get; set; } = string.Empty;
}

public class StudyAppointmentDto
{
    public Guid Id { get; set; }
    public DateTime ScheduledAt { get; set; }
}

public class StudyListItemResponse
{
    public string StudyUid { get; set; } = string.Empty;
    public StudyPatientDto Patient { get; set; } = new();
    public StudyAppointmentDto Appointment { get; set; } = new();
    public DateOnly StudyDate { get; set; }
    public string Status { get; set; } = string.Empty;
}

public class StudyListResponse
{
    public List<StudyListItemResponse> Items { get; set; } = [];
    public int Total { get; set; }
}

public class StudyDetailResponse : StudyListItemResponse
{
    public string Modality { get; set; } = "CT";
    public string? SeriesDescription { get; set; }
    public int SliceCount { get; set; }
    public bool HasSignedReport { get; set; }
    public Guid? SignedReportId { get; set; }
}