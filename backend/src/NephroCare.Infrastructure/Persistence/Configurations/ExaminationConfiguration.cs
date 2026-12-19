using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;
using NephroCare.Infrastructure.Persistence.Seed;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class ExaminationConfiguration : IEntityTypeConfiguration<Examination>
{
    public void Configure(EntityTypeBuilder<Examination> builder)
    {
        builder.HasIndex(e => e.AppointmentId).IsUnique();   // one examination per appointment

        builder.HasData(
            new Examination
            {
                Id = 1, AppointmentId = 1, Icd10Code = "N18.5",
                Findings = "Chronic kidney disease stage 5, hypertension, mild leg edema. Dialysis plan recommended.",
                ExaminedAt = SeedValues.Utc(2026, 11, 10, 7, 20),
                CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
            },
            new Examination
            {
                Id = 2, AppointmentId = 2, Icd10Code = "N18.6",
                Findings = "End-stage renal disease on hemodialysis, HBV positive, anemia. Continue isolation protocol.",
                ExaminedAt = SeedValues.Utc(2026, 11, 10, 7, 50),
                CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
            });
    }
}
