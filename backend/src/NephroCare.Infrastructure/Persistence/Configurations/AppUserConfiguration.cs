using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;
using NephroCare.Infrastructure.Persistence.Seed;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class AppUserConfiguration : IEntityTypeConfiguration<AppUser>
{
    public void Configure(EntityTypeBuilder<AppUser> builder)
    {
        builder.Property(u => u.Role).HasConversion<string>().HasMaxLength(16);

        builder.HasIndex(u => u.Phone).IsUnique();
        builder.HasIndex(u => u.Guid).IsUnique();

        AppUser U(int id, string phone, Role role) => new()
        {
            Id = id, Guid = SeedValues.Id(1, id), Phone = phone,
            HashedPassword = SeedValues.DefaultPasswordHash, MustChangePassword = true,
            Role = role, IsActive = true,
            CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
        };

        builder.HasData(
            U(1, "+201200032134", Role.Admin),
            U(2, "+201011111101", Role.Doctor),
            U(3, "+201011111102", Role.Doctor),
            U(4, "+201022222201", Role.Nurse),
            U(5, "+201022222202", Role.Nurse),
            U(6, "+201033333301", Role.Receptionist),
            U(7, "+201155555501", Role.Patient),
            U(8, "+201155555502", Role.Patient),
            U(9, "+201155555503", Role.Patient),
            U(10, "+201155555504", Role.Patient),
            U(11, "+201155555505", Role.Patient));
    }
}
