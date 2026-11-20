using NephroCare.Application.DTOs.Patients;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Mappers.Mappings;

public static class PatientMapper
{
    // Wire values match the API contract and the frontend: male/female, AVF/AVG/CVC, unknown/none/HBV/HCV.
    public static string ToApiName(this Gender gender) => gender == Gender.Male ? "male" : "female";

    public static string ToApiName(this VascularAccess access) => access.ToString();

    public static string ToApiName(this InfectionStatus status) => status switch
    {
        InfectionStatus.Unknown => "unknown",
        InfectionStatus.None => "none",
        _ => status.ToString()                                     // HBV, HCV
    };

    public static bool TryParseVascularAccess(string? value, out VascularAccess access) =>
        Enum.TryParse(value?.Trim(), ignoreCase: true, out access)
        && Enum.IsDefined(access) && !int.TryParse(value, out _);

    public static bool TryParseInfectionStatus(string? value, out InfectionStatus status) =>
        Enum.TryParse(value?.Trim(), ignoreCase: true, out status)
        && Enum.IsDefined(status) && !int.TryParse(value, out _);

    /// <summary>Load with .Include(p => p.User).</summary>
    public static PatientResponse ToResponse(this Patient p) => Fill(new PatientResponse(), p);

    public static PatchPatientResponse ToPatchResponse(this Patient p, List<Guid> moved, List<Guid> flagged)
    {
        var r = Fill(new PatchPatientResponse(), p);
        r.MovedSessions = moved;
        r.FlaggedSessions = flagged;
        return r;
    }

    private static T Fill<T>(T r, Patient p) where T : PatientResponse
    {
        r.UserId = p.User.Guid;
        r.NationalId = p.NationalId;
        r.FullName = p.FullName;
        r.Phone = p.User.Phone;
        r.DateOfBirth = p.DateOfBirth;
        r.Gender = p.Gender.ToApiName();
        r.VascularAccess = p.VascularAccess?.ToApiName();
        r.InfectionStatus = p.InfectionStatus.ToApiName();
        r.InsuranceProvider = p.InsuranceProvider;
        r.IsActive = p.User.IsActive;
        return r;
    }

    // ------------------------------------------------------------------ chart / portal items

    private static PersonRef? Ref(Staff? s) => s?.User is null ? null : new PersonRef(s.User.Guid, s.FullName);

    /// <summary>Load with Doctor.User.</summary>
    public static PatientAppointmentItem ToItem(this Appointment a) => new()
    {
        Id = a.Guid,
        Doctor = Ref(a.Doctor),
        Type = a.Type,
        ScheduledAt = a.ScheduledAt,
        Status = a.Status
    };

    /// <summary>Load with Doctor.User.</summary>
    public static PatientPrescriptionItem ToItem(this Prescription p) => new()
    {
        Id = p.Id,
        Doctor = Ref(p.Doctor),
        ExaminationId = p.ExaminationId,
        DrugName = p.DrugName,
        Dose = p.Dose,
        Frequency = p.Frequency,
        StartDate = p.StartDate,
        EndDate = p.EndDate
    };

    /// <summary>Load with Appointment.</summary>
    public static PatientStudyItem ToItem(this ImagingStudy s) => new()
    {
        StudyUid = s.StudyInstanceUid,
        AppointmentId = s.Appointment?.Guid,
        StudyDate = s.StudyDate,
        Status = s.Status
    };

    /// <summary>Load with Author.User and Study.</summary>
    public static PatientReportItem ToItem(this MedicalReport r) => new()
    {
        Id = r.Guid,
        Type = r.Type,
        Status = r.Status,
        Author = Ref(r.Author),
        Impression = r.Impression,
        StudyUid = r.Study?.StudyInstanceUid,
        ExaminationId = r.ExaminationId,
        SignedAt = r.SignedAt,
        CreatedAt = r.CreatedAt
    };

    public static PatientInvoiceItem ToItem(this Invoice i) => new()
    {
        InvoiceNumber = i.InvoiceNumber,
        IssuedAt = i.IssuedAt,
        Status = i.Status,
        TotalEgp = i.TotalEgp,
        PaymentMethod = i.PaymentMethod,
        PaidAt = i.PaidAt
    };

    public static PatientDialysisPlanItem ToItem(this DialysisPlan p) => new()
    {
        Id = p.Guid,
        DayPattern = p.DayPattern.ToString(),
        Shift = p.Shift,
        DurationMin = p.DurationMin,
        TargetUfMl = p.TargetUfMl,
        DryWeightKg = p.DryWeightKg,
        StartDate = p.StartDate,
        EndDate = p.EndDate,
        Status = p.Status
    };

    /// <summary>Load with Plan and Station.</summary>
    public static PatientDialysisSessionItem ToItem(this DialysisSession s) => new()
    {
        Id = s.Guid,
        PlanId = s.Plan.Guid,
        SessionDate = s.SessionDate,
        Shift = s.Shift,
        Status = s.Status,
        StationCode = s.Station?.Code,
        PreWeightKg = s.PreWeightKg,
        PostWeightKg = s.PostWeightKg,
        PreBpSys = s.PreBpSys,
        PreBpDia = s.PreBpDia,
        PostBpSys = s.PostBpSys,
        PostBpDia = s.PostBpDia
    };
}
