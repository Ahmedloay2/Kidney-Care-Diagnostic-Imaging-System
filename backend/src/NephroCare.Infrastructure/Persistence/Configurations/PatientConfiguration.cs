using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;
using NephroCare.Infrastructure.Persistence.Seed;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class PatientConfiguration : IEntityTypeConfiguration<Patient>
{
    public void Configure(EntityTypeBuilder<Patient> builder)
    {
        builder.Property(p => p.Gender).HasConversion<string>().HasMaxLength(8);
        builder.Property(p => p.VascularAccess).HasConversion<string>().HasMaxLength(8);
        builder.Property(p => p.InfectionStatus).HasConversion<string>().HasMaxLength(8);

        builder.HasIndex(p => p.NationalId).IsUnique();
        builder.HasIndex(p => p.UserId).IsUnique();
        // Name search (case-insensitive, Arabic normalized) needs an expression index:
        // add it with migrationBuilder.Sql in a migration, EF cannot express it here.

        // National IDs follow the rules: century digit 2/3, valid birth date, governorate code,
        // 13th digit odd = male, even = female.
        Patient P(int id, string nid, string name, DateOnly dob, Gender g, VascularAccess? va,
                  InfectionStatus inf, string? insurance) => new()
        {
            Id = id, UserId = id + 6, NationalId = nid, FullName = name, DateOfBirth = dob, Gender = g,
            VascularAccess = va, InfectionStatus = inf, InsuranceProvider = insurance,
            CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
        };

        builder.HasData(
            P(1, "29001010100011", "Mahmoud Ali Hassan", new DateOnly(1990, 1, 1), Gender.Male, VascularAccess.AVF, InfectionStatus.None, "Misr Insurance"),
            P(2, "28505150200022", "Fatma Ibrahim Salem", new DateOnly(1985, 5, 15), Gender.Female, VascularAccess.AVG, InfectionStatus.HBV, "Allianz Egypt"),
            P(3, "27811200100031", "Khaled Mohamed Nour", new DateOnly(1978, 11, 20), Gender.Male, VascularAccess.AVF, InfectionStatus.None, "AXA Egypt"),
            P(4, "29207082100042", "Nadia Samir Fouad", new DateOnly(1992, 7, 8), Gender.Female, VascularAccess.CVC, InfectionStatus.HCV, "Misr Insurance"),
            P(5, "26503120100051", "Youssef Adel Mansour", new DateOnly(1965, 3, 12), Gender.Male, null, InfectionStatus.Unknown, null));
    }
}
