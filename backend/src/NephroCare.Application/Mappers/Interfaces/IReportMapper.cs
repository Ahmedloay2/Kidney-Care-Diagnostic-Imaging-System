using NephroCare.Application.DTOs.Patients;
using NephroCare.Application.DTOs.Reports;
using NephroCare.Application.Interfaces.Hl7;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Interfaces;

public interface IReportMapper
{
    ReportResponse ToResponse(MedicalReport report, CdssResult? acceptedAi = null);
    ReportAiVolumes? ToHl7Volumes(ReportAiVolumesResponse? volumes);
}
