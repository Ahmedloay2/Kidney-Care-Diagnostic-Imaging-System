using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Hemodialysis;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Auth;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Mappings;
using NephroCare.Application.Services.Hemodialysis;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services;

public class DialysisPlansService(
    IRepository<DialysisPlan> plans,
    IRepository<Patient> patients,
    IRepository<DialysisSession> sessions,
    IRepository<AuditLog> auditLogs,
    IDialysisScheduler scheduler,
    ISessionPlacementService placement,
    IClinicCalendar calendar,
    IClock clock,
    IUnitOfWork unitOfWork,
    ICurrentActor actor,
    ICurrentUserService currentUser,
    IAuditService audit,
    IOptions<ClinicSettings> options) : IDialysisPlansService
{
    private const string DuplicateError = "The plan or one of its sessions conflicts with existing data. Reload and try again.";

    // ------------------------------------------------------------------ read

    public async Task<PagedResult<PlanResponse>> GetPlansAsync(PlanListQuery query, CancellationToken ct = default)
    {
        PlanStatus? status = null;
        if (!string.IsNullOrWhiteSpace(query.Status))
        {
            if (!DialysisNames.TryParsePlanStatus(query.Status, out var parsed))
                throw new ValidationException("status", "status must be active or stopped.");
            status = parsed;
        }
        var patientGuid = query.Patient;

        var (items, total) = await plans.GetPageAsync(
            p => (status == null || p.Status == status) && (patientGuid == null || p.Patient.User.Guid == patientGuid),
            q => q.OrderByDescending(p => p.CreatedAt).ThenByDescending(p => p.Id),
            query.Page, query.PageSize, DialysisIncludes.PlanPeople, ct);

        var autoStopped = await AutoStoppedIdsAsync(items, ct);
        var reason = AutoStopReason();
        return new PagedResult<PlanResponse>(
            items.Select(p => p.ToResponse(autoStopped.Contains(p.Id), reason)).ToList(), total);
    }

    public async Task<PlanDetailResponse> GetPlanAsync(Guid planId, CancellationToken ct = default)
    {
        var plan = await LoadPlanAsync(planId, ct);
        var items = await sessions.GetAllAsync(s => s.PlanId == plan.Id, DialysisIncludes.SessionAll, ct);
        var autoStopped = await AutoStoppedIdsAsync([plan], ct);

        return new PlanDetailResponse
        {
            Plan = plan.ToResponse(autoStopped.Contains(plan.Id), AutoStopReason()),
            Sessions = items.OrderBy(s => s.SessionDate).Select(s => s.ToFull(placement)).ToList(),
            UnplacedDates = await scheduler.GetUnplacedDatesAsync(plan, ct)
        };
    }

    public async Task<DialysisSummaryResponse> GetPatientSummaryAsync(Guid patientId, CancellationToken ct = default)
    {
        var patient = await patients.GetByAsync(p => p.User.Guid == patientId, q => q.Include(p => p.User), ct)
            ?? throw new NotFoundException("Patient not found.");

        var patientPlans = await plans.GetAllAsync(p => p.PatientId == patient.Id, DialysisIncludes.PlanPeople, ct);
        var activePlan = patientPlans.FirstOrDefault(p => p.Status == PlanStatus.Active);

        var allSessions = await sessions.GetAllAsync(s => s.Plan.PatientId == patient.Id, DialysisIncludes.SessionAll, ct);
        var ordered = allSessions
            .OrderByDescending(s => s.SessionDate)
            .ThenByDescending(s => s.Shift)
            .ToList();

        var withPre = ordered.Where(s => s.PreWeightKg.HasValue).ToList();
        var withPost = ordered.Where(s => s.PostWeightKg.HasValue).ToList();
        var withBoth = ordered.Where(s => s.PreWeightKg.HasValue && s.PostWeightKg.HasValue).ToList();

        return new DialysisSummaryResponse
        {
            PatientId = patientId,
            ActivePlan = activePlan?.ToResponse(),
            TotalSessions = ordered.Count,
            CompletedSessions = ordered.Count(s => s.Status == SessionStatus.Completed),
            MissedSessions = ordered.Count(s => s.Status == SessionStatus.Missed),
            CancelledSessions = ordered.Count(s => s.Status == SessionStatus.Cancelled),
            ScheduledSessions = ordered.Count(s => s.Status is SessionStatus.Scheduled or SessionStatus.InProgress),
            AvgPreWeightKg = withPre.Count > 0 ? Math.Round(withPre.Average(s => s.PreWeightKg!.Value), 2) : null,
            AvgPostWeightKg = withPost.Count > 0 ? Math.Round(withPost.Average(s => s.PostWeightKg!.Value), 2) : null,
            AvgWeightLossKg = withBoth.Count > 0 ? Math.Round(withBoth.Average(s => s.PreWeightKg!.Value - s.PostWeightKg!.Value), 2) : null,
            Sessions = ordered.Select(s => s.ToFull(placement)).ToList()
        };
    }

    // ------------------------------------------------------------------ create

    public async Task<PlanCreatedResponse> CreateAsync(CreatePlanRequest request, CancellationToken ct = default)
    {
        if (!DialysisNames.TryParseDayPattern(request.DayPattern, out var pattern))
            throw new ValidationException("day_pattern", "day_pattern must be SMW or STT.");
        if (!DialysisNames.TryParseShift(request.Shift, out var shift))
            throw new ValidationException("shift", "shift must be morning, afternoon or evening.");
        var start = request.StartDate!.Value;
        if (request.EndDate is DateOnly end && end < start)
            throw new ValidationException("end_date", "end_date cannot be before start_date.");

        var patientGuid = request.PatientId!.Value;
        var patient = await patients.GetByAsync(p => p.User.Guid == patientGuid, q => q.Include(p => p.User), ct)
            ?? throw new NotFoundException("Patient not found.");

        if (await plans.ExistByAsync(p => p.PatientId == patient.Id && p.Status == PlanStatus.Active, ct))
            throw new ConflictException("The patient already has an active dialysis plan.");
        if (patient.InfectionStatus == InfectionStatus.Unknown)
            throw new ValidationException("patient_id", "A plan cannot be created while the patient's infection status is unknown.");

        var doctor = await actor.GetStaffAsync(ct);
        var plan = new DialysisPlan
        {
            PatientId = patient.Id, Patient = patient,
            DoctorId = doctor.Id, Doctor = doctor,
            DayPattern = pattern, Shift = shift,
            DurationMin = (short)request.DurationMin!.Value,
            TargetUfMl = request.TargetUfMl!.Value,
            DryWeightKg = Math.Round(request.DryWeightKg!.Value, 1, MidpointRounding.AwayFromZero),
            StartDate = start, EndDate = request.EndDate,
            Status = PlanStatus.Active
        };

        var generated = new GenerationResult([], []);
        try
        {
            await unitOfWork.ExecuteInTransactionAsync(async () =>
            {
                await plans.AddAsync(plan, ct);
                await unitOfWork.SaveChangesAsync(ct);                       // generates plan.Id
                generated = await scheduler.GenerateAsync(plan, ct);
                await audit.LogAsync(doctor.UserId, "plan_create", "dialysis_plan", plan.Id,
                    new { patient_id = patientGuid, day_pattern = pattern.ToApiName(), shift = shift.ToString(),
                          created = generated.Created.Count, unplaced = generated.Unplaced.Count }, ct);
                await unitOfWork.SaveChangesAsync(ct);
            }, ct);
        }
        catch (DbUpdateException ex) when (IsDuplicate(ex))
        {
            throw new ConflictException(DuplicateError);
        }

        return new PlanCreatedResponse
        {
            Plan = plan.ToResponse(),
            CreatedSessions = generated.Created.Select(s => s.ToFull(placement)).ToList(),
            UnplacedDates = generated.Unplaced
        };
    }

    // ------------------------------------------------------------------ patch

    public async Task<PlanResponse> PatchAsync(Guid planId, PatchPlanRequest request, CancellationToken ct = default)
    {
        var plan = await LoadPlanAsync(planId, ct);
        if (plan.Status == PlanStatus.Stopped)
            throw new ConflictException("The plan is stopped and cannot be edited.");

        var changed = new List<string>();
        var oldPattern = plan.DayPattern;
        var oldShift = plan.Shift;
        var oldDry = plan.DryWeightKg;

        if (request.DayPattern is not null)
        {
            if (!DialysisNames.TryParseDayPattern(request.DayPattern, out var newPattern))
                throw new ValidationException("day_pattern", "day_pattern must be SMW or STT.");
            plan.DayPattern = newPattern;
        }
        if (request.Shift is not null)
        {
            if (!DialysisNames.TryParseShift(request.Shift, out var newShift))
                throw new ValidationException("shift", "shift must be morning, afternoon or evening.");
            plan.Shift = newShift;
        }
        if (request.DurationMin is int duration && duration != plan.DurationMin)
        { plan.DurationMin = (short)duration; changed.Add("duration_min"); }
        if (request.TargetUfMl is int uf && uf != plan.TargetUfMl)
        { plan.TargetUfMl = uf; changed.Add("target_uf_ml"); }
        if (request.DryWeightKg is decimal dryInput)
        {
            var dry = Math.Round(dryInput, 1, MidpointRounding.AwayFromZero);
            if (dry != plan.DryWeightKg) { plan.DryWeightKg = dry; changed.Add("dry_weight_kg"); }
        }
        if (request.EndDateSet && request.EndDate != plan.EndDate)
        {
            if (request.EndDate is DateOnly newEnd && newEnd < plan.StartDate)
                throw new ValidationException("end_date", "end_date cannot be before start_date.");
            plan.EndDate = request.EndDate;
            changed.Add("end_date");
        }

        var rescheduled = plan.DayPattern != oldPattern || plan.Shift != oldShift;
        if (plan.DayPattern != oldPattern) changed.Add("day_pattern");
        if (plan.Shift != oldShift) changed.Add("shift");
        if (changed.Count == 0) return plan.ToResponse();

        var actorId = await actor.GetUserIdAsync(ct);
        try
        {
            await unitOfWork.ExecuteInTransactionAsync(async () =>
            {
                if (rescheduled)
                {
                    await scheduler.ReplanFutureAsync(plan, ct);
                    await scheduler.GenerateAsync(plan, ct);
                }
                await audit.LogAsync(actorId, "plan_update", "dialysis_plan", plan.Id, new { changed }, ct);
                if (changed.Contains("dry_weight_kg"))
                    await audit.LogAsync(actorId, "dry_weight_change", "dialysis_plan", plan.Id,
                        new { from = oldDry, to = plan.DryWeightKg }, ct);
                await unitOfWork.SaveChangesAsync(ct);
            }, ct);
        }
        catch (DbUpdateException ex) when (IsDuplicate(ex))
        {
            throw new ConflictException(DuplicateError);
        }

        return plan.ToResponse();
    }

    // ------------------------------------------------------------------ stop

    public async Task<PlanResponse> StopAsync(Guid planId, CancellationToken ct = default)
    {
        var plan = await LoadPlanAsync(planId, ct);
        if (plan.Status == PlanStatus.Stopped) throw new ConflictException("The plan is already stopped.");

        var actorId = await actor.GetUserIdAsync(ct);
        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            plan.Status = PlanStatus.Stopped;
            var cancelled = await scheduler.CancelFutureAsync(plan, "Plan stopped", ct);
            await audit.LogAsync(actorId, "plan_stop", "dialysis_plan", plan.Id, new { cancelled_sessions = cancelled }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return plan.ToResponse();
    }

    // ------------------------------------------------------------------ generate / make-up

    public async Task<GenerateSessionsResponse> GenerateSessionsAsync(Guid planId, CancellationToken ct = default)
    {
        var plan = await LoadPlanAsync(planId, ct);
        if (plan.Status == PlanStatus.Stopped) throw new ConflictException("The plan is stopped.");

        var actorId = await actor.GetUserIdAsync(ct);
        var generated = new GenerationResult([], []);
        try
        {
            await unitOfWork.ExecuteInTransactionAsync(async () =>
            {
                generated = await scheduler.GenerateAsync(plan, ct);
                await audit.LogAsync(actorId, "sessions_generate", "dialysis_plan", plan.Id,
                    new { created = generated.Created.Count, unplaced = generated.Unplaced.Count }, ct);
                await unitOfWork.SaveChangesAsync(ct);
            }, ct);
        }
        catch (DbUpdateException ex) when (IsDuplicate(ex))
        {
            throw new ConflictException(DuplicateError);
        }

        return new GenerateSessionsResponse
        {
            Created = generated.Created.Select(s => s.SessionDate).ToList(),
            Unplaced = generated.Unplaced
        };
    }

    public async Task<object> AddMakeupSessionAsync(Guid planId, MakeupSessionRequest request, CancellationToken ct = default)
    {
        var plan = await LoadPlanAsync(planId, ct);
        if (plan.Status == PlanStatus.Stopped) throw new ConflictException("The plan is stopped.");

        var date = request.SessionDate!.Value;
        if (date < clock.LocalToday)
            throw new ValidationException("session_date", "The date cannot be in the past.");
        if (date < plan.StartDate || (plan.EndDate is DateOnly end && date > end))
            throw new ValidationException("session_date", "The date is outside the plan's dates.");
        if (calendar.HasShiftStarted(date, plan.Shift))
            throw new ValidationException("session_date", "The plan's shift has already started on that date.");
        if (await sessions.ExistByAsync(s => s.PlanId == plan.Id && s.SessionDate == date, ct))
            throw new ConflictException("The plan already has a session on that date.");

        var actorId = await actor.GetUserIdAsync(ct);
        DialysisSession? session = null;
        try
        {
            await unitOfWork.ExecuteInTransactionAsync(async () =>
            {
                session = await scheduler.TryPlaceAsync(plan, date, ct);
                if (session is null) return;
                await audit.LogAsync(actorId, "session_makeup", "dialysis_plan", plan.Id, new { session_date = date }, ct);
                await unitOfWork.SaveChangesAsync(ct);
            }, ct);
        }
        catch (DbUpdateException ex) when (IsDuplicate(ex))
        {
            throw new ConflictException(DuplicateError);
        }

        if (session is null)
            throw new ValidationException("session_date", "No free matching station for that date and shift.");

        return IsReceptionist ? session.ToBrief(placement) : session.ToFull(placement);
    }

    // ------------------------------------------------------------------ helpers

    private async Task<DialysisPlan> LoadPlanAsync(Guid planId, CancellationToken ct) =>
        await plans.GetByAsync(p => p.Guid == planId, DialysisIncludes.PlanPeople, ct)
        ?? throw new NotFoundException("Dialysis plan not found.");

    // Stopped plans with a "plan_auto_stop" audit row written by the system were stopped by the missed-sessions rule.
    private async Task<HashSet<int>> AutoStoppedIdsAsync(IEnumerable<DialysisPlan> items, CancellationToken ct)
    {
        var stoppedIds = items.Where(p => p.Status == PlanStatus.Stopped).Select(p => p.Id).ToList();
        if (stoppedIds.Count == 0) return [];

        var rows = await auditLogs.GetAllAsync(
            a => a.Action == AuditActions.DialysisPlanAutoStop && a.Entity == "dialysis_plan"
                 && a.EntityId != null && stoppedIds.Contains(a.EntityId.Value),
            cancellationToken: ct);
        return rows.Select(a => a.EntityId!.Value).ToHashSet();
    }

    private string AutoStopReason() => $"{options.Value.MaxConsecutiveMissed} consecutive missed sessions";

    private bool IsReceptionist =>
        string.Equals(currentUser.Role, nameof(Role.Receptionist), StringComparison.OrdinalIgnoreCase);

    private static bool IsDuplicate(DbUpdateException ex) =>
        ex.InnerException?.Message.Contains("duplicate key", StringComparison.OrdinalIgnoreCase) == true;
}