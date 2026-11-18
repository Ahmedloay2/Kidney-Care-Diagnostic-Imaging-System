using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class Hl7MessageConfiguration : IEntityTypeConfiguration<Hl7Message>
{
    public void Configure(EntityTypeBuilder<Hl7Message> builder)
    {
        builder.Property(m => m.Direction).HasConversion<string>().HasMaxLength(8);
        builder.Property(m => m.ProcessingStatus).HasConversion<string>().HasMaxLength(10);
        builder.Property(m => m.AckCode).HasConversion<string>().HasMaxLength(2).IsFixedLength();

        // MSH-10 is unique: a repeated control ID is answered with AA and creates nothing.
        builder.HasIndex(m => m.MessageControlId).IsUnique();
        builder.HasIndex(m => new { m.Direction, m.ProcessingStatus });   // outbox: pending outbound rows
    }
}
