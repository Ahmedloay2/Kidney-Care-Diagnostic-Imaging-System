using NephroCare.Application.DTOs.Examinations;

namespace NephroCare.Application.Interfaces.IServices;

public interface IExaminationsService
{
    Task<ExaminationResponse> CreateAsync(Guid appointmentId, CreateExaminationRequest request, CancellationToken ct = default);
    Task<ExaminationResponse> GetAsync(Guid appointmentId, CancellationToken ct = default);
    Task<ExaminationResponse> PatchAsync(Guid appointmentId, PatchExaminationRequest request, CancellationToken ct = default);
}