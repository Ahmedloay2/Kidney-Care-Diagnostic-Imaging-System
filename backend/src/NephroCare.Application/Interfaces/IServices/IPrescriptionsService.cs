using NephroCare.Application.DTOs.Prescriptions;

namespace NephroCare.Application.Interfaces.IServices;

public interface IPrescriptionsService
{
    Task<PrescriptionResponse> CreateFromAppointmentAsync(Guid appointmentId, CreatePrescriptionRequest request, CancellationToken ct = default);
    Task<PrescriptionResponse> CreateForPatientAsync(Guid patientUserId, CreatePrescriptionRequest request, CancellationToken ct = default);
    Task<PrescriptionResponse> PatchAsync(int prescriptionId, PatchPrescriptionRequest request, CancellationToken ct = default);
    Task<List<PrescriptionResponse>> GetForPatientAsync(Guid patientUserId, CancellationToken ct = default);
}