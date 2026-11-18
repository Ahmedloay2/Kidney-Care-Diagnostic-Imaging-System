using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;
using NephroCare.Infrastructure.Persistence.Seed;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class InvoiceItemConfiguration : IEntityTypeConfiguration<InvoiceItem>
{
    public void Configure(EntityTypeBuilder<InvoiceItem> builder)
    {
        builder.ToTable("invoice_item", t =>
        {
            // Each line is exactly one visit or one session, quantity 1.
            t.HasCheckConstraint("ck_item_one_source", "(appointment_id IS NULL) <> (session_id IS NULL)");
            t.HasCheckConstraint("ck_item_quantity", "quantity = 1");
            t.HasCheckConstraint("ck_item_amount", "amount_egp = quantity * unit_price_egp");
        });

        // Lines belong to their invoice (every other FK is Restrict).
        builder.HasOne(i => i.Invoice)
            .WithMany(inv => inv.Items)
            .HasForeignKey(i => i.InvoiceId)
            .OnDelete(DeleteBehavior.Cascade);

        // "An item is on at most one unpaid or paid invoice" depends on the invoice status, so it
        // cannot be a plain index: the billing use case enforces it with row locks.
        builder.HasIndex(i => i.AppointmentId);
        builder.HasIndex(i => i.SessionId);

        builder.HasData(
            new InvoiceItem
            {
                Id = 1, InvoiceId = 1, ServiceId = 1, Icd10Code = "N18.5", AppointmentId = 1,
                Quantity = 1, UnitPriceEgp = 300m, AmountEgp = 300m,
                CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
            },
            new InvoiceItem
            {
                Id = 2, InvoiceId = 2, ServiceId = 1, Icd10Code = "N18.6", AppointmentId = 2,
                Quantity = 1, UnitPriceEgp = 300m, AmountEgp = 300m,
                CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
            },
            new InvoiceItem
            {
                Id = 3, InvoiceId = 2, ServiceId = 6, Icd10Code = "N18.6", SessionId = 7,
                Quantity = 1, UnitPriceEgp = 1500m, AmountEgp = 1500m,
                CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
            });
    }
}
