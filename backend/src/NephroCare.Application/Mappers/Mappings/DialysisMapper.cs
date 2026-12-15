using NephroCare.Application.DTOs.Hemodialysis;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Mappers.Mappings;

public sealed class DialysisMapper(IPatientMapper patientMapper) : IDialysisMapper
{
    public StationResponse ToResponse(Station s) => new()
    {
        Id = s.Id, Code = s.Code, MachineSerial = s.MachineSerial,
        Isolation = s.Isolation.ToApiName(), Status = s.Status
    };

    // Needs Patient.User and Doctor loaded.
    public PlanResponse ToResponse(DialysisPlan p, bool autoStopped = false, string? autoStopReason = null) => new()
    {
        Id = p.Guid,
        PatientId = p.Patient.User.Guid,
        PatientName = p.Patient.FullName,
        DoctorName = p.Doctor.FullName,
        DayPattern = p.DayPattern.ToApiName(),
        Shift = p.Shift,
        DurationMin = p.DurationMin,
        TargetUfMl = p.TargetUfMl,
        DryWeightKg = p.DryWeightKg,
        StartDate = p.StartDate,
        EndDate = p.EndDate,
        Status = p.Status,
        AutoStopped = autoStopped,
        AutoStopReason = autoStopped ? autoStopReason : null
    };

    public SessionPatientResponse ToSessionPatient(Patient p) => new()
    {
        UserId = p.User.Guid, FullName = p.FullName, InfectionStatus = patientMapper.ToApiName(p.InfectionStatus)
    };

    // Flags only matter while the session can still be started.
    public List<string> FlagsFor(DialysisSession s, ISessionPlacementService placement) =>
        s.Status == SessionStatus.Scheduled ? placement.GetFlags(s.Station, s.Plan.Patient.InfectionStatus).ToList() : [];

    // Needs Plan.Patient.User and Station loaded.
    public SessionBriefResponse ToBrief(DialysisSession s, ISessionPlacementService placement) =>
        Fill(new SessionBriefResponse(), s, placement);

    // Also needs Nurse.User loaded when a nurse is set.
    public SessionResponse ToFull(DialysisSession s, ISessionPlacementService placement)
    {
        var r = Fill(new SessionResponse(), s, placement);
        r.Nurse = s.Nurse is { User: not null } n ? new SessionNurseResponse { UserId = n.User.Guid, FullName = n.FullName } : null;
        r.PreWeightKg = s.PreWeightKg;
        r.PostWeightKg = s.PostWeightKg;
        r.PreBpSys = s.PreBpSys;
        r.PreBpDia = s.PreBpDia;
        r.PostBpSys = s.PostBpSys;
        r.PostBpDia = s.PostBpDia;
        r.MissedReason = s.Status == SessionStatus.Missed ? s.MissedReason : null;
        return r;
    }

    private T Fill<T>(T r, DialysisSession s, ISessionPlacementService placement) where T : SessionBriefResponse
    {
        r.Id = s.Guid;
        r.PlanId = s.Plan.Guid;
        r.Patient = ToSessionPatient(s.Plan.Patient);
        r.StationId = s.StationId;
        r.StationCode = s.Station.Code;
        r.SessionDate = s.SessionDate;
        r.Shift = s.Shift;
        r.Status = s.Status;
        r.IsMakeup = !placement.IsPatternDay(s.Plan.DayPattern, s.SessionDate);
        r.Flags = FlagsFor(s, placement);
        r.CancelReason = s.Status == SessionStatus.Cancelled ? s.MissedReason : null;   // one column holds both reasons
        return r;
    }
}