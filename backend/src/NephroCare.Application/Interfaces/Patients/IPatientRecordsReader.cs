using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Patients;

namespace NephroCare.Application.Interfaces.Patients;

public interface IPatientRecordsReader
{
    Task<(List<PatientAppointmentItem> Items, int Total)> AppointmentsAsync(
        int patientId, int page, int pageSize, CancellationToken ct);
    Task<(List<PatientPrescriptionItem> Items, int Total)> PrescriptionsAsync(
        int patientId, int page, int pageSize, CancellationToken ct);
    Task<(List<PatientStudyItem> Items, int Total)> StudiesAsync(
        int patientId, bool reportedOnly, int page, int pageSize, CancellationToken ct);
    Task<(List<PatientReportItem> Items, int Total)> ReportsAsync(
        int patientId, bool signedOnly, int page, int pageSize, CancellationToken ct);
    Task<(List<PatientInvoiceItem> Items, int Total)> InvoicesAsync(
        int patientId, int page, int pageSize, CancellationToken ct);
    Task<PatientDialysisPlanItem?> ActivePlanAsync(int patientId, CancellationToken ct);
    Task<(List<PatientDialysisSessionItem> Items, int Total)> SessionsAsync(
        int patientId, int page, int pageSize, CancellationToken ct);
    Task<AutoStopBanner?> AutoStopBannerAsync(int patientId, CancellationToken ct);
}
