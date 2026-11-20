using Microsoft.EntityFrameworkCore;
using NephroCare.Application.Common;
using NephroCare.Domain.Entities;

namespace NephroCare.Infrastructure.Persistence;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<AppUser> AppUsers => Set<AppUser>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<Staff> Staff => Set<Staff>();
    public DbSet<Patient> Patients => Set<Patient>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<Examination> Examinations => Set<Examination>();
    public DbSet<Prescription> Prescriptions => Set<Prescription>();
    public DbSet<Icd10Code> Icd10Codes => Set<Icd10Code>();
    public DbSet<Station> Stations => Set<Station>();
    public DbSet<DialysisPlan> DialysisPlans => Set<DialysisPlan>();
    public DbSet<DialysisSession> DialysisSessions => Set<DialysisSession>();
    public DbSet<ImagingStudy> ImagingStudies => Set<ImagingStudy>();
    public DbSet<CdssResult> CdssResults => Set<CdssResult>();
    public DbSet<MedicalReport> MedicalReports => Set<MedicalReport>();
    public DbSet<Service> Services => Set<Service>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<InvoiceItem> InvoiceItems => Set<InvoiceItem>();
    public DbSet<Hl7Message> Hl7Messages => Set<Hl7Message>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // No hard deletes: every relationship found through the annotations is Restrict.
        // Refresh tokens and invoice items opt in to Cascade in their own configuration.
        foreach (var fk in modelBuilder.Model.GetEntityTypes().SelectMany(e => e.GetForeignKeys()))
            fk.DeleteBehavior = DeleteBehavior.Restrict;

        // Applies every IEntityTypeConfiguration<T> in this assembly (one class per table).
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

        // Patient name search: NameSearch.Normalize(...) in a query runs as the SQL function
        // created by the PatientNameSearch migration, which backs the trigram index.
        modelBuilder.HasDbFunction(typeof(NameSearch).GetMethod(nameof(NameSearch.Normalize), [typeof(string)])!)
            .HasName(NameSearch.SqlFunctionName)
            .HasSchema("public");
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        StampAuditFields();
        return base.SaveChangesAsync(cancellationToken);
    }

    public override int SaveChanges()
    {
        StampAuditFields();
        return base.SaveChanges();
    }

    // Sets CreatedAt / UpdatedAt on any entity that has them. ExecuteUpdateAsync bypasses this,
    // so set UpdatedAt yourself in guarded updates.
    private void StampAuditFields()
    {
        var now = DateTime.UtcNow;
        foreach (var entry in ChangeTracker.Entries())
        {
            if (entry.State is not (EntityState.Added or EntityState.Modified)) continue;

            if (entry.State == EntityState.Added && entry.Metadata.FindProperty("CreatedAt") is not null)
                entry.Property("CreatedAt").CurrentValue = now;

            if (entry.Metadata.FindProperty("UpdatedAt") is not null)
                entry.Property("UpdatedAt").CurrentValue = now;
        }
    }
}
