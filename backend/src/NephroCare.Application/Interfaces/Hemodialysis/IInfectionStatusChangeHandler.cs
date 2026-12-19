using NephroCare.Domain.Enums;

namespace NephroCare.Application.Interfaces.IServices;

public sealed record InfectionStatusChangeResult(List<Guid> MovedSessions, List<Guid> FlaggedSessions)
{
    public static InfectionStatusChangeResult None => new([], []);
}

/// <summary>
/// Called by Patients when a doctor changes a patient's infection status, inside the same
/// transaction and before SaveChanges. Hemodialysis implements it: re-place the patient's future
/// scheduled sessions on stations matching the new isolation type, flag the ones that cannot move.
/// </summary>
public interface IInfectionStatusChangeHandler
{
    Task<InfectionStatusChangeResult> HandleAsync(int patientId, InfectionStatus newStatus, CancellationToken ct = default);
}
