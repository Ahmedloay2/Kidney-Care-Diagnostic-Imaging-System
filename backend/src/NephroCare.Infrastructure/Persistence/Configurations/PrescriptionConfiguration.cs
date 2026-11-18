using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;
using NephroCare.Infrastructure.Persistence.Seed;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class PrescriptionConfiguration : IEntityTypeConfiguration<Prescription>
{
    public void Configure(EntityTypeBuilder<Prescription> builder)
    {
        builder.HasIndex(p => p.PatientId);

        Prescription Rx(int id, int patient, int exam, string drug, string dose, string freq) => new()
        {
            Id = id, PatientId = patient, DoctorId = 2, ExaminationId = exam,
            DrugName = drug, Dose = dose, Frequency = freq, StartDate = new DateOnly(2026, 11, 10),
            CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
        };

        builder.HasData(
            Rx(1, 1, 1, "Amlodipine", "5 mg", "Once daily"),
            Rx(2, 1, 1, "Calcium carbonate", "500 mg", "Three times daily with meals"),
            Rx(3, 2, 2, "Epoetin alfa", "4000 IU", "Three times weekly after dialysis"),
            Rx(4, 2, 2, "Entecavir", "0.5 mg", "Once daily"));
    }
}
