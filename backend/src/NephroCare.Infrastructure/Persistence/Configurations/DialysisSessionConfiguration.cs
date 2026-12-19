using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;
using NephroCare.Infrastructure.Persistence.Seed;

namespace NephroCare.Infrastructure.Persistence.Configurations;

public class DialysisSessionConfiguration : IEntityTypeConfiguration<DialysisSession>
{
    public void Configure(EntityTypeBuilder<DialysisSession> builder)
    {
        builder.ToTable("dialysis_session", t =>
        {
            t.HasCheckConstraint("ck_session_pre_weight", "pre_weight_kg IS NULL OR pre_weight_kg BETWEEN 20 AND 300");
            t.HasCheckConstraint("ck_session_post_weight", "post_weight_kg IS NULL OR post_weight_kg BETWEEN 20 AND 300");
            t.HasCheckConstraint("ck_session_pre_bp",
                "(pre_bp_sys IS NULL OR pre_bp_sys BETWEEN 50 AND 260) AND (pre_bp_dia IS NULL OR pre_bp_dia BETWEEN 30 AND 160) " +
                "AND (pre_bp_sys IS NULL OR pre_bp_dia IS NULL OR pre_bp_sys > pre_bp_dia)");
            t.HasCheckConstraint("ck_session_post_bp",
                "(post_bp_sys IS NULL OR post_bp_sys BETWEEN 50 AND 260) AND (post_bp_dia IS NULL OR post_bp_dia BETWEEN 30 AND 160) " +
                "AND (post_bp_sys IS NULL OR post_bp_dia IS NULL OR post_bp_sys > post_bp_dia)");
        });

        builder.Property(s => s.Shift).HasConversion<string>().HasMaxLength(10);
        builder.Property(s => s.Status).HasConversion<string>().HasMaxLength(16);

        builder.HasIndex(s => s.Guid).IsUnique();

        // One live session per station, date and shift (cancelled and missed free the station).
        builder.HasIndex(s => new { s.StationId, s.SessionDate, s.Shift })
            .IsUnique()
            .HasFilter("status IN ('Scheduled','InProgress','Completed')")
            .HasDatabaseName("ux_session_station_date_shift_live");

        // One row per plan and date in any status, so cancelled dates stay cancelled.
        builder.HasIndex(s => new { s.PlanId, s.SessionDate })
            .IsUnique()
            .HasDatabaseName("ux_session_plan_date");

        // Plan 1: patient 1, S01, morning (Sat/Mon/Wed). Plan 2: patient 2 (HBV), S05, afternoon (Sun/Tue/Thu).
        // Plan 3: patient 4 (HCV), S06, evening (Sat/Mon/Wed). "Today" in the seed is Wed 2026-11-18.
        static DialysisSession S(int id, int plan, int station, int? nurse, DateOnly date, Shift shift, SessionStatus status,
            decimal? preW = null, decimal? postW = null, short? preSys = null, short? preDia = null,
            short? postSys = null, short? postDia = null, string? missed = null) => new()
        {
            Id = id, Guid = SeedValues.Id(4, id), PlanId = plan, StationId = station, NurseId = nurse,
            SessionDate = date, Shift = shift, Status = status,
            PreWeightKg = preW, PostWeightKg = postW,
            PreBpSys = preSys, PreBpDia = preDia, PostBpSys = postSys, PostBpDia = postDia,
            MissedReason = missed,
            CreatedAt = SeedValues.Now, UpdatedAt = SeedValues.Now
        };

        var done = SessionStatus.Completed;
        var sched = SessionStatus.Scheduled;

        builder.HasData(
            S(1, 1, 1, 4, new DateOnly(2026, 11, 9), Shift.Morning, done, 74.8m, 72.7m, 150, 90, 135, 80),
            S(2, 1, 1, 4, new DateOnly(2026, 11, 11), Shift.Morning, done, 75.1m, 72.6m, 148, 88, 132, 78),
            S(3, 1, 1, 4, new DateOnly(2026, 11, 14), Shift.Morning, done, 75.6m, 72.5m, 152, 92, 136, 82),
            S(4, 1, 1, 4, new DateOnly(2026, 11, 16), Shift.Morning, done, 74.9m, 72.4m, 146, 86, 130, 78),
            S(5, 1, 1, null, new DateOnly(2026, 11, 18), Shift.Morning, sched),
            S(6, 1, 1, null, new DateOnly(2026, 11, 21), Shift.Morning, sched),

            S(7, 2, 5, 5, new DateOnly(2026, 11, 15), Shift.Afternoon, done, 65.2m, 63.1m, 140, 85, 128, 76),
            S(8, 2, 5, 5, new DateOnly(2026, 11, 17), Shift.Afternoon, done, 65.0m, 62.9m, 138, 84, 126, 76),
            S(9, 2, 5, null, new DateOnly(2026, 11, 19), Shift.Afternoon, sched),
            S(10, 2, 5, null, new DateOnly(2026, 11, 22), Shift.Afternoon, sched),

            S(11, 3, 6, 5, new DateOnly(2026, 11, 14), Shift.Evening, SessionStatus.Missed,
                missed: "Patient had a fever and could not attend"),
            S(12, 3, 6, 5, new DateOnly(2026, 11, 16), Shift.Evening, done, 60.8m, 58.6m, 138, 84, 126, 74),
            S(13, 3, 6, null, new DateOnly(2026, 11, 18), Shift.Evening, sched),
            S(14, 3, 6, null, new DateOnly(2026, 11, 21), Shift.Evening, sched));
    }
}
