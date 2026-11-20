using NephroCare.Application.Interfaces.IServices;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services.Patients;

/// <summary>
/// Placeholder until the Hemodialysis module registers its own IInfectionStatusChangeHandler
/// (replace the registration in DependencyInjection).
/// </summary>
public sealed class NoOpInfectionStatusChangeHandler : IInfectionStatusChangeHandler
{
    public Task<InfectionStatusChangeResult> HandleAsync(int patientId, InfectionStatus newStatus, CancellationToken ct = default) =>
        Task.FromResult(InfectionStatusChangeResult.None);
}
