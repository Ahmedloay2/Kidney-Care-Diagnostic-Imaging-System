namespace NephroCare.Application.Interfaces;

public sealed record OrthancStudyInfo(
    string OrthancId, string StudyInstanceUid, string PatientId, DateOnly? StudyDate, IReadOnlyList<string> Modalities);

public interface IOrthancClient
{
    /// <summary>Orthanc ids of every study it holds. Throws ExternalServiceException (502) when Orthanc fails.</summary>
    Task<List<string>> ListStudyIdsAsync(CancellationToken ct = default);

    /// <summary>Null when Orthanc has no such study.</summary>
    Task<OrthancStudyInfo?> GetStudyAsync(string orthancId, CancellationToken ct = default);
}