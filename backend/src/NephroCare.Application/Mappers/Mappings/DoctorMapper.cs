using NephroCare.Application.DTOs.Doctors;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Mappings;

public sealed class DoctorMapper : IDoctorMapper
{
    // Load the staff row with .Include(s => s.User)
    public DoctorResponse ToResponse(Staff staff) => new()
    {
        UserId = staff.User.Guid,
        FullName = staff.FullName
    };
}