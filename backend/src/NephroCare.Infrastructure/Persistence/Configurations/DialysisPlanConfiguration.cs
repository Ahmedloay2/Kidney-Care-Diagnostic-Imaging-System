using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;
using NephroCare.Infrastructure.Persistence.Seed;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class DialysisPlanConfiguration : IEntityTypeConfiguration<DialysisPlan>
{
    public void Configure(EntityTypeBuilder<DialysisPlan> builder)
    {
        builder.Property(p => p.DayPattern).HasConversion<string>().HasMaxLength(3);
        builder.Property(p => p.Shift).HasConversion<string>().HasMaxLength(10);
        builder.Property(p => p.Status).HasConversion<string>().HasMaxLength(10);

        builder.HasIndex(p => p.Guid).IsUnique();

        // One active plan per patient.
        builder.HasIndex(p => p.PatientId)
            .IsUnique()
            .HasFilter("status = 'Active'")
            .HasDatabaseName("ux_plan_patient_active");

        DialysisPlan P(int id, int patient, DayPattern pattern, Shift shift, short min, int uf, decimal dry) => new()
        {
            Id = id, Guid = SeedValues.Id(3, id), PatientId = patient, DoctorId = 2,
            DayPattern = pattern, Shift = shift, DurationMin = min, TargetUfMl = uf, DryWeightKg = dry,
            StartDate = new DateOnly(2026, 11, 1), EndDate = null, Status = PlanStatus.Active,
            CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
        };

        builder.HasData(
            P(1, 1, DayPattern.SMW, Shift.Morning, 240, 2500, 72.5m),
            P(2, 2, DayPattern.STT, Shift.Afternoon, 240, 2000, 63.0m),
            P(3, 4, DayPattern.SMW, Shift.Evening, 210, 2200, 58.5m));
    }
}
