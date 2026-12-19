using NephroCare.Application.DTOs.Patients;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Mappers.Mappings;

public sealed class PatientMapper : IPatientMapper
{
    // Wire values match the API contract and the frontend: male/female, AVF/AVG/CVC, unknown/none/HBV/HCV.
    public string ToApiName(Gender gender) => gender == Gender.Male ? "male" : "female";

    public string ToApiName(VascularAccess access) => access.ToString();

    public string ToApiName(InfectionStatus status) => status switch
    {
        InfectionStatus.Unknown => "unknown",
        InfectionStatus.None => "none",
        _ => status.ToString()                                     // HBV, HCV
    };

    public bool TryParseVascularAccess(string? value, out VascularAccess access) =>
        Enum.TryParse(value?.Trim(), ignoreCase: true, out access)
        && Enum.IsDefined(access) && !int.TryParse(value, out _);

    public bool TryParseInfectionStatus(string? value, out InfectionStatus status) =>
        Enum.TryParse(value?.Trim(), ignoreCase: true, out status)
        && Enum.IsDefined(status) && !int.TryParse(value, out _);

    /// <summary>Load with .Include(p => p.User).</summary>
    public PatientResponse ToResponse(Patient p) => Fill(new PatientResponse(), p);

    public PatchPatientResponse ToPatchResponse(Patient p, List<Guid> moved, List<Guid> flagged)
    {
        var r = Fill(new PatchPatientResponse(), p);
        r.MovedSessions = moved;
        r.FlaggedSessions = flagged;
        return r;
    }

    private T Fill<T>(T r, Patient p) where T : PatientResponse
    {
        r.UserId = p.User.Guid;
        r.NationalId = p.NationalId;
        r.FullName = p.FullName;
        r.Phone = p.User.Phone;
        r.DateOfBirth = p.DateOfBirth;
        r.Gender = ToApiName(p.Gender);
        r.VascularAccess = p.VascularAccess is VascularAccess access ? ToApiName(access) : null;
        r.InfectionStatus = ToApiName(p.InfectionStatus);
        r.InsuranceProvider = p.InsuranceProvider;
        r.IsActive = p.User.IsActive;
        return r;
    }

    // ------------------------------------------------------------------ chart / portal items

    private static PersonRef? Ref(Staff? s) => s?.User is null ? null : new PersonRef(s.User.Guid, s.FullName);

    /// <summary>Load with Doctor.User.</summary>
    public PatientAppointmentItem ToItem(Appointment a) => new()
    {
        Id = a.Guid,
        Doctor = Ref(a.Doctor),
        Type = a.Type,
        ScheduledAt = a.ScheduledAt,
        Status = a.Status
    };

    /// <summary>Load with Doctor.User.</summary>
    public PatientPrescriptionItem ToItem(Prescription p) => new()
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
    public PatientStudyItem ToItem(ImagingStudy s) => new()
    {
        StudyUid = s.StudyInstanceUid,
        AppointmentId = s.Appointment?.Guid,
        StudyDate = s.StudyDate,
        Status = s.Status
    };

    /// <summary>Load with Author.User and Study.</summary>
    public PatientReportItem ToItem(MedicalReport r) => new()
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

    public PatientInvoiceItem ToItem(Invoice i) => new()
    {
        InvoiceNumber = i.InvoiceNumber,
        IssuedAt = i.IssuedAt,
        Status = i.Status,
        TotalEgp = i.TotalEgp,
        PaymentMethod = i.PaymentMethod,
        PaidAt = i.PaidAt
    };

    public PatientDialysisPlanItem ToItem(DialysisPlan p) => new()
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
    public PatientDialysisSessionItem ToItem(DialysisSession s) => new()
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
