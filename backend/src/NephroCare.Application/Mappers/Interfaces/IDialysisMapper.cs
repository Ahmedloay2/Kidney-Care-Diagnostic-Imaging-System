using NephroCare.Application.DTOs.Hemodialysis;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Interfaces;

public interface IDialysisMapper
{
    StationResponse ToResponse(Station station);
    PlanResponse ToResponse(DialysisPlan plan, bool autoStopped = false, string? autoStopReason = null);
    SessionPatientResponse ToSessionPatient(Patient patient);
    List<string> FlagsFor(DialysisSession session, ISessionPlacementService placement);
    SessionBriefResponse ToBrief(DialysisSession session, ISessionPlacementService placement);
    SessionResponse ToFull(DialysisSession session, ISessionPlacementService placement);
}
