using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class ImagingStudyConfiguration : IEntityTypeConfiguration<ImagingStudy>
{
    public void Configure(EntityTypeBuilder<ImagingStudy> builder)
    {
        builder.Property(s => s.Status).HasConversion<string>().HasMaxLength(16);

        builder.HasIndex(s => s.StudyInstanceUid).IsUnique();
        builder.HasIndex(s => s.AppointmentId).IsUnique();   // exactly one study per CT read appointment
        builder.HasIndex(s => s.PatientId);

        // No seed: studies must exist in Orthanc. They are imported when a CT arrives.
    }
}
