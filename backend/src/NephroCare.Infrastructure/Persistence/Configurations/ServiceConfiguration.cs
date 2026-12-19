using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;
using NephroCare.Infrastructure.Persistence.Seed;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class ServiceConfiguration : IEntityTypeConfiguration<Service>
{
    public void Configure(EntityTypeBuilder<Service> builder)
    {
        builder.ToTable("service", t => t.HasCheckConstraint("ck_service_price", "price_egp > 0"));

        builder.Property(s => s.Category).HasConversion<string>().HasMaxLength(16);

        builder.HasIndex(s => new { s.Category, s.Name }).IsUnique();

        Service S(int id, string name, ServiceCategory cat, decimal price) => new()
        {
            Id = id, Name = name, Category = cat, PriceEgp = price,
            CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
        };

        builder.HasData(
            S(1, "Nephrology Consultation", ServiceCategory.Consultation, 300m),
            S(2, "Follow-up Consultation", ServiceCategory.Consultation, 200m),
            S(3, "CT Abdomen Report", ServiceCategory.CtRead, 800m),
            S(4, "CT Kidney Protocol Report", ServiceCategory.CtRead, 1000m),
            S(5, "Hemodialysis Session - Standard", ServiceCategory.Dialysis, 1200m),
            S(6, "Hemodialysis Session - Isolation", ServiceCategory.Dialysis, 1500m));
    }
}
