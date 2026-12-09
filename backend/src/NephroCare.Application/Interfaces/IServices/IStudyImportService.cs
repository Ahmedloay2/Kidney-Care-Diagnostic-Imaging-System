using NephroCare.Application.DTOs.Imaging;

namespace NephroCare.Application.Interfaces.IServices;

public interface IStudyImportService
{
    /// <summary>Orthanc says a study is stable. Unmatched studies are written to the audit log.</summary>
    Task<ImportResultResponse> ImportFromNotificationAsync(string orthancId, CancellationToken ct = default);

    /// <summary>Rescans Orthanc and imports every study that matches.</summary>
    Task<SyncStudiesResponse> SyncAsync(CancellationToken ct = default);

    /// <summary>One study. Used by both of the above (Sync calls it in a scope of its own per study).</summary>
    Task<ImportResultResponse> ImportAsync(string orthancId, int? auditUserId, bool auditIgnored, CancellationToken ct = default);

    Task<StudyListResponse> ListStudiesAsync(string? patient, string? status, CancellationToken ct = default);

    Task<StudyDetailResponse> GetStudyDetailAsync(string studyUid, CancellationToken ct = default);

    Task<List<StudyListItemResponse>> GetPatientStudiesAsync(Guid patientUserId, CancellationToken ct = default);

    Task<StudyDetailResponse> ReassignStudyAsync(string studyUid, ReassignStudyRequest request, CancellationToken ct = default);
}