using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;
using NephroCare.Infrastructure.Persistence.Seed;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class StaffConfiguration : IEntityTypeConfiguration<Staff>
{
    public void Configure(EntityTypeBuilder<Staff> builder)
    {
        builder.Property(s => s.StaffType).HasConversion<string>().HasMaxLength(16);

        builder.HasIndex(s => s.UserId).IsUnique();       // one staff row per login

        Staff S(int id, string name, StaffType type) => new()
        {
            Id = id, UserId = id, FullName = name, StaffType = type,
            CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
        };

        builder.HasData(
            S(1, "Admin User", StaffType.Admin),
            S(2, "Dr. Ahmed Hassan", StaffType.Doctor),
            S(3, "Dr. Mona Khaled", StaffType.Doctor),
            S(4, "Salma Ibrahim", StaffType.Nurse),
            S(5, "Omar Fathy", StaffType.Nurse),
            S(6, "Hana Mostafa", StaffType.Receptionist));
    }
}
