using NephroCare.Application.DTOs.Patients;
using NephroCare.Application.DTOs.Reports;
using NephroCare.Application.Interfaces.Hl7;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Mappings;

public sealed class ReportMapper : IReportMapper
{
    /// <summary>
    /// Load with Patient.User, Author.User, Study and Examination.Appointment.
    /// <paramref name="acceptedAi"/> is the study's accepted AI result (radiology only), else null.
    /// </summary>
    public ReportResponse ToResponse(MedicalReport r, CdssResult? acceptedAi = null) => new()
    {
        Id = r.Guid,
        Type = r.Type,
        Status = r.Status,
        Patient = new PersonRef(r.Patient.User.Guid, r.Patient.FullName),
        Author = new PersonRef(r.Author.User.Guid, r.Author.FullName),
        Impression = r.Impression,
        Study = r.Study is null ? null : new ReportStudyRef(r.Study.StudyInstanceUid, r.Study.StudyDate, r.Study.Status),
        Examination = r.Examination is null ? null
            : new ReportExaminationRef(r.Examination.Id, r.Examination.Appointment.Guid, r.Examination.Icd10Code, r.Examination.ExaminedAt),
        SignedAt = r.SignedAt,
        CreatedAt = r.CreatedAt,
        UpdatedAt = r.UpdatedAt,
        AiVolumes = acceptedAi is null ? null : new ReportAiVolumesResponse
        {
            ModelVersion = acceptedAi.ModelVersion,
            LeftKidneyVolumeMl = acceptedAi.LeftKidneyVolumeMl,
            RightKidneyVolumeMl = acceptedAi.RightKidneyVolumeMl,
            TumorDetected = acceptedAi.TumorDetected,
            TumorVolumeMl = acceptedAi.TumorVolumeMl,
            ReviewedAt = acceptedAi.ReviewedAt
        }
    };

    public ReportAiVolumes? ToHl7Volumes(ReportAiVolumesResponse? v) =>
        v is null ? null : new ReportAiVolumes(v.LeftKidneyVolumeMl, v.RightKidneyVolumeMl, v.TumorVolumeMl, v.TumorDetected);
}
