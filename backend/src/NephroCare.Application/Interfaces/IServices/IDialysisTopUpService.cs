namespace NephroCare.Application.Interfaces.IServices;

public interface IDialysisTopUpService
{
    Task<List<int>> GetActivePlanIdsAsync(CancellationToken ct = default);

    /// <summary>Generates the missing sessions for one plan. Returns how many were created.</summary>
    Task<int> TopUpAsync(int planId, CancellationToken ct = default);
}