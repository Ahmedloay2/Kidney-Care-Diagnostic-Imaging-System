using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class CdssResultConfiguration : IEntityTypeConfiguration<CdssResult>
{
    public void Configure(EntityTypeBuilder<CdssResult> builder)
    {
        builder.Property(r => r.Status).HasConversion<string>().HasMaxLength(10);
        builder.Property(r => r.MaskFormat).HasConversion<string>().HasMaxLength(10);
        builder.Property(r => r.ReviewStatus).HasConversion<string>().HasMaxLength(10);

        // The running row is inserted first and acts as the lock.
        builder.HasIndex(r => new { r.StudyId, r.ModelVersion }).IsUnique();
    }
}
