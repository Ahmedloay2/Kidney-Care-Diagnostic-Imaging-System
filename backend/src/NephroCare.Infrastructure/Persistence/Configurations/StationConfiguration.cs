using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;
using NephroCare.Infrastructure.Persistence.Seed;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class StationConfiguration : IEntityTypeConfiguration<Station>
{
    public void Configure(EntityTypeBuilder<Station> builder)
    {
        builder.Property(s => s.Isolation).HasConversion<string>().HasMaxLength(8);
        builder.Property(s => s.Status).HasConversion<string>().HasMaxLength(16);

        builder.HasIndex(s => s.Code).IsUnique();
        builder.HasIndex(s => s.MachineSerial).IsUnique();

        Station S(int id, IsolationType iso, StationStatus status = StationStatus.Available) => new()
        {
            Id = id, Code = $"S{id:D2}", MachineSerial = $"NX-{1000 + id}",
            Isolation = iso, Status = status,
            CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
        };

        builder.HasData(
            S(1, IsolationType.None),
            S(2, IsolationType.None),
            S(3, IsolationType.None),
            S(4, IsolationType.None, StationStatus.Maintenance),   // example of a station under maintenance
            S(5, IsolationType.HBV),
            S(6, IsolationType.HCV));
    }
}
