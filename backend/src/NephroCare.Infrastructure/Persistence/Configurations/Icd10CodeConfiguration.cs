using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;
using NephroCare.Infrastructure.Persistence.Seed;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class Icd10CodeConfiguration : IEntityTypeConfiguration<Icd10Code>
{
    public void Configure(EntityTypeBuilder<Icd10Code> builder)
    {
        Icd10Code C(string code, string description) => new()
        {
            Code = code, Description = description,
            CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
        };

        // Small subset for the demo; replace with the WHO nephrology/urology subset later.
        builder.HasData(
            C("N17.9", "Acute kidney failure, unspecified"),
            C("N18.3", "Chronic kidney disease, stage 3"),
            C("N18.4", "Chronic kidney disease, stage 4"),
            C("N18.5", "Chronic kidney disease, stage 5"),
            C("N18.6", "End stage renal disease"),
            C("N20.0", "Calculus of kidney"),
            C("N28.1", "Cyst of kidney, acquired"),
            C("N39.0", "Urinary tract infection, site not specified"),
            C("C64", "Malignant neoplasm of kidney, except renal pelvis"),
            C("I12.0", "Hypertensive renal disease with renal failure"),
            C("D63.1", "Anaemia in chronic kidney disease"),
            C("E11.2", "Type 2 diabetes mellitus with renal complications"));
    }
}
