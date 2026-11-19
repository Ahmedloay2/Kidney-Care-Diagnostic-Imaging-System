using NephroCare.Application.DTOs.Doctors;

namespace NephroCare.Application.Interfaces.IServices;

public interface IDoctorsService
{
    Task<List<DoctorResponse>> GetDoctorsAsync(CancellationToken ct = default);
    Task<SlotsResponse> GetSlotsAsync(Guid doctorId, SlotsQuery query, CancellationToken ct = default);
}