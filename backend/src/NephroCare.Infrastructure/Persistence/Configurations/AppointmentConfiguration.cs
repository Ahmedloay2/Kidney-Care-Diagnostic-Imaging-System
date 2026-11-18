using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;
using NephroCare.Infrastructure.Persistence.Seed;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class AppointmentConfiguration : IEntityTypeConfiguration<Appointment>
{
    public void Configure(EntityTypeBuilder<Appointment> builder)
    {
        builder.Property(a => a.Type).HasConversion<string>().HasMaxLength(16);
        builder.Property(a => a.Status).HasConversion<string>().HasMaxLength(16);

        builder.HasIndex(a => a.Guid).IsUnique();
        builder.HasIndex(a => new { a.PatientId, a.ScheduledAt });

        // No double booking: cancelled and no-show rows free the slot.
        builder.HasIndex(a => new { a.DoctorId, a.ScheduledAt })
            .IsUnique()
            .HasFilter("status IN ('Booked','CheckedIn','Completed')")
            .HasDatabaseName("ux_appointment_doctor_time_live");

        Appointment A(int id, int patient, int doctor, AppointmentType type, DateTime at, AppointmentStatus status) => new()
        {
            Id = id, Guid = SeedValues.Id(2, id), PatientId = patient, DoctorId = doctor,
            Type = type, ScheduledAt = at, Status = status,
            CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
        };

        builder.HasData(
            A(1, 1, 2, AppointmentType.Consultation, SeedValues.Utc(2026, 11, 10, 7, 0), AppointmentStatus.Completed),
            A(2, 2, 2, AppointmentType.Consultation, SeedValues.Utc(2026, 11, 10, 7, 30), AppointmentStatus.Completed),
            // Open CT read for patient 3: push a DICOM study with PatientID 27811200100031 to Orthanc, then Sync.
            A(3, 3, 3, AppointmentType.CtRead, SeedValues.Utc(2026, 11, 25, 8, 0), AppointmentStatus.Booked),
            A(4, 4, 3, AppointmentType.Consultation, SeedValues.Utc(2026, 11, 19, 8, 0), AppointmentStatus.Booked),
            A(5, 5, 2, AppointmentType.Consultation, SeedValues.Utc(2026, 11, 12, 7, 0), AppointmentStatus.NoShow));
    }
}
