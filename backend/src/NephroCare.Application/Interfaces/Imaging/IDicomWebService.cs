namespace NephroCare.Application.Interfaces.IServices;

public interface IDicomWebService
{
    Task<string> GetAuthorizedStudyPathAsync(
        string studyUid, string? rest, string? queryString, CancellationToken ct = default);
}
