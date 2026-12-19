using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class MedicalReportConfiguration : IEntityTypeConfiguration<MedicalReport>
{
    public void Configure(EntityTypeBuilder<MedicalReport> builder)
    {
        // The report type decides which link is required.
        builder.ToTable("medical_report", t => t.HasCheckConstraint("ck_report_type_links",
            "(type = 'Examination' AND examination_id IS NOT NULL AND study_id IS NULL) OR " +
            "(type = 'Radiology' AND study_id IS NOT NULL AND examination_id IS NULL) OR " +
            "(type = 'DialysisSummary' AND study_id IS NULL AND examination_id IS NULL)"));

        builder.Property(r => r.Type).HasConversion<string>().HasMaxLength(20);
        builder.Property(r => r.Status).HasConversion<string>().HasMaxLength(8);

        builder.HasIndex(r => r.Guid).IsUnique();

        // One draft or signed report per study and per examination (voided ones free the slot).
        builder.HasIndex(r => r.StudyId)
            .IsUnique()
            .HasFilter("study_id IS NOT NULL AND status IN ('Draft','Signed')")
            .HasDatabaseName("ux_report_study_live");
        builder.HasIndex(r => r.ExaminationId)
            .IsUnique()
            .HasFilter("examination_id IS NOT NULL AND status IN ('Draft','Signed')")
            .HasDatabaseName("ux_report_examination_live");
    }
}
