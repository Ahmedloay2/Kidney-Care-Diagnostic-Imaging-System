using NephroCare.Application.DTOs.Doctors;
using NephroCare.Domain.Entities;

namespace NephroCare.Application.Mappers.Mappings;

public static class DoctorMapper
{
    // Load the staff row with .Include(s => s.User)
    public static DoctorResponse ToResponse(this Staff staff) => new()
    {
        UserId = staff.User.Guid,
        FullName = staff.FullName
    };
}