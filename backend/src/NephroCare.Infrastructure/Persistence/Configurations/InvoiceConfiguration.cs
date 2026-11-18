using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;
using NephroCare.Infrastructure.Persistence.Seed;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class InvoiceConfiguration : IEntityTypeConfiguration<Invoice>
{
    public void Configure(EntityTypeBuilder<Invoice> builder)
    {
        builder.ToTable("invoice", t => t.HasCheckConstraint("ck_invoice_total", "total_egp >= 0"));

        builder.Property(i => i.Status).HasConversion<string>().HasMaxLength(10);
        builder.Property(i => i.PaymentMethod).HasConversion<string>().HasMaxLength(16);

        builder.HasIndex(i => i.InvoiceNumber).IsUnique();
        builder.HasIndex(i => i.IdempotencyKey).IsUnique();
        builder.HasIndex(i => i.PatientId);

        builder.HasData(
            new Invoice
            {
                Id = 1, InvoiceNumber = "INV-2026-000001", PatientId = 1,
                IssuedAt = SeedValues.Utc(2026, 11, 10, 9, 0), TotalEgp = 300m,
                IdempotencyKey = SeedValues.Id(5, 1), Status = InvoiceStatus.Paid,
                PaymentMethod = PaymentMethod.Cash, PaymentReference = "PAY-20261110-0001",
                PaidAt = SeedValues.Utc(2026, 11, 10, 9, 5),
                CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
            },
            new Invoice
            {
                Id = 2, InvoiceNumber = "INV-2026-000002", PatientId = 2,
                IssuedAt = SeedValues.Utc(2026, 11, 17, 10, 0), TotalEgp = 1800m,
                IdempotencyKey = SeedValues.Id(5, 2), Status = InvoiceStatus.Unpaid,
                CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
            });
    }
}
