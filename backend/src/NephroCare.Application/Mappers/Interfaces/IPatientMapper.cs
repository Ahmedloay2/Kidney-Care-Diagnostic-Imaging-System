using NephroCare.Application.DTOs.Patients;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Mappers.Interfaces;

public interface IPatientMapper
{
    string ToApiName(Gender gender);
    string ToApiName(VascularAccess access);
    string ToApiName(InfectionStatus status);
    bool TryParseVascularAccess(string? value, out VascularAccess access);
    bool TryParseInfectionStatus(string? value, out InfectionStatus status);
    PatientResponse ToResponse(Patient patient);
    PatchPatientResponse ToPatchResponse(Patient patient, List<Guid> moved, List<Guid> flagged);
    PatientAppointmentItem ToItem(Appointment appointment);
    PatientPrescriptionItem ToItem(Prescription prescription);
    PatientStudyItem ToItem(ImagingStudy study);
    PatientReportItem ToItem(MedicalReport report);
    PatientInvoiceItem ToItem(Invoice invoice);
    PatientDialysisPlanItem ToItem(DialysisPlan plan);
    PatientDialysisSessionItem ToItem(DialysisSession session);
}
