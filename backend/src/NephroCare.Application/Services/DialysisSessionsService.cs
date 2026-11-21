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

public class DialysisSessionsService(
    IRepository<DialysisSession> sessions,
    IRepository<Station> stations,
    ISessionTransitions transitions,
    ISessionPlacementService placement,
    IDialysisScheduler scheduler,
    IClock clock,
    IUnitOfWork unitOfWork,
    ICurrentActor actor,
    ICurrentUserService currentUser,
    IAuditService audit,
    IOptions<ClinicSettings> options) : IDialysisSessionsService
{
    private const string Changed = "The session was changed by someone else. Reload and try again.";

    // ------------------------------------------------------------------ read

    public async Task<PagedResult<object>> GetSessionsAsync(SessionListQuery query, CancellationToken ct = default)
    {
        var (shift, status) = ParseFilters(query.Shift, query.Status);
        var date = query.Date;
        var patientGuid = query.Patient;

        Func<IQueryable<DialysisSession>, IOrderedQueryable<DialysisSession>> order;
        if (date is null)
            order = q => q.OrderByDescending(s => s.SessionDate).ThenByDescending(s => s.Id);
        else   // one day: morning, afternoon, evening (the column is text, so order explicitly)
            order = q => q.OrderBy(s => s.Shift == Shift.Morning ? 0 : s.Shift == Shift.Afternoon ? 1 : 2)
                          .ThenBy(s => s.StationId).ThenBy(s => s.Id);

        var (items, total) = await sessions.GetPageAsync(
            s => (date == null || s.SessionDate == date)
                 && (shift == null || s.Shift == shift)
                 && (status == null || s.Status == status)
                 && (patientGuid == null || s.Plan.Patient.User.Guid == patientGuid),
            order, query.Page, query.PageSize, DialysisIncludes.SessionAll, ct);

        return new PagedResult<object>(items.Select(MapForRole).ToList(), total);
    }

    public async Task<PagedResult<object>> GetTodayAsync(DateQuery query, CancellationToken ct = default)
    {
        var date = query.Date ?? clock.LocalToday;
        var items = await sessions.GetAllAsync(s => s.SessionDate == date, DialysisIncludes.SessionAll, ct);

        var ordered = items
            .OrderBy(s => s.Shift == Shift.Morning ? 0 : s.Shift == Shift.Afternoon ? 1 : 2)
            .ThenBy(s => s.Station.Code, StringComparer.Ordinal)
            .Select(MapForRole).ToList();
        return new PagedResult<object>(ordered, ordered.Count);
    }

    public async Task<SessionResponse> GetSessionAsync(Guid sessionId, CancellationToken ct = default) =>
        (await LoadAsync(sessionId, ct)).ToFull(placement);

    // ------------------------------------------------------------------ start / record / complete

    public async Task<SessionResponse> StartAsync(Guid sessionId, CancellationToken ct = default)
    {
        var s = await LoadAsync(sessionId, ct);

        if (s.Status != SessionStatus.Scheduled)
            throw new ConflictException("Only a scheduled session can be started.");
        if (s.SessionDate != clock.LocalToday)
            throw new ValidationException("session_date", "Only today's sessions can be started.");
        var flags = placement.GetFlags(s.Station, s.Plan.Patient.InfectionStatus);
        if (flags.Count > 0)
            throw new ValidationException("flags", "The session has unresolved flags: " + string.Join(", ", flags) + ".");

        var nurse = await actor.GetStaffAsync(ct);
        await TransitionAsync(s, [SessionStatus.Scheduled], SessionStatus.InProgress, nurse.Id, null,
            "session_start", nurse.UserId, ct);
        return s.ToFull(placement);
    }

    public async Task<SessionResponse> RecordAsync(Guid sessionId, RecordVitalsRequest r, CancellationToken ct = default)
    {
        var s = await LoadAsync(sessionId, ct);
        if (s.Status is SessionStatus.Cancelled or SessionStatus.Missed)
            throw new ConflictException("Measurements cannot be recorded for a cancelled or missed session.");

        // only the values that were sent change; the nurse may correct values at any time
        var preW = r.PreWeightKg is decimal v1 ? Math.Round(v1, 1, MidpointRounding.AwayFromZero) : s.PreWeightKg;
        var postW = r.PostWeightKg is decimal v2 ? Math.Round(v2, 1, MidpointRounding.AwayFromZero) : s.PostWeightKg;
        var preSys = r.PreBpSys is int v3 ? (short)v3 : s.PreBpSys;
        var preDia = r.PreBpDia is int v4 ? (short)v4 : s.PreBpDia;
        var postSys = r.PostBpSys is int v5 ? (short)v5 : s.PostBpSys;
        var postDia = r.PostBpDia is int v6 ? (short)v6 : s.PostBpDia;

        if (preSys is short ps && preDia is short pd && ps <= pd)
            throw new ValidationException("pre_bp", "Pre-dialysis systolic BP must be greater than diastolic BP.");
        if (postSys is short qs && postDia is short qd && qs <= qd)
            throw new ValidationException("post_bp", "Post-dialysis systolic BP must be greater than diastolic BP.");

        var changes = new Dictionary<string, object?>();
        void Track(string name, object? before, object? after)
        {
            if (!Equals(before, after)) changes[name] = new { before, after };
        }
        Track("pre_weight_kg", s.PreWeightKg, preW);
        Track("post_weight_kg", s.PostWeightKg, postW);
        Track("pre_bp_sys", s.PreBpSys, preSys);
        Track("pre_bp_dia", s.PreBpDia, preDia);
        Track("post_bp_sys", s.PostBpSys, postSys);
        Track("post_bp_dia", s.PostBpDia, postDia);
        if (changes.Count == 0) return s.ToFull(placement);

        s.PreWeightKg = preW; s.PostWeightKg = postW;
        s.PreBpSys = preSys; s.PreBpDia = preDia;
        s.PostBpSys = postSys; s.PostBpDia = postDia;

        var userId = await actor.GetUserIdAsync(ct);
        await audit.LogAsync(userId, "session_record", "dialysis_session", s.Id, new { changes }, ct);   // before and after
        await unitOfWork.SaveChangesAsync(ct);
        return s.ToFull(placement);
    }

    public async Task<SessionResponse> CompleteAsync(Guid sessionId, CancellationToken ct = default)
    {
        var s = await LoadAsync(sessionId, ct);
        if (s.Status != SessionStatus.InProgress)
            throw new ConflictException("Only an in-progress session can be completed.");

        if (s.PreWeightKg is null || s.PostWeightKg is null || s.PreBpSys is null || s.PreBpDia is null
            || s.PostBpSys is null || s.PostBpDia is null)
            throw new ValidationException("vitals",
                "Pre-weight, post-weight, pre-dialysis BP and post-dialysis BP are all required to complete a session.");

        var userId = await actor.GetUserIdAsync(ct);
        await TransitionAsync(s, [SessionStatus.InProgress], SessionStatus.Completed, null, null,
            "session_complete", userId, ct);
        return s.ToFull(placement);
    }

    // ------------------------------------------------------------------ missed (with the auto-stop rule)

    public async Task<SessionResponse> MarkMissedAsync(Guid sessionId, MissedSessionRequest request, CancellationToken ct = default)
    {
        var s = await LoadAsync(sessionId, ct);
        if (s.Status != SessionStatus.Scheduled)
            throw new ConflictException("Only a scheduled session can be marked as missed.");

        var reason = (request.Reason ?? request.MissedReason)?.Trim();
        if (string.IsNullOrEmpty(reason))
            throw new ValidationException("reason", "A reason is required.");
        if (s.SessionDate > clock.LocalToday)
            throw new ValidationException("session_date", "A future session cannot be marked as missed.");

        var userId = await actor.GetUserIdAsync(ct);
        var plan = s.Plan;
        var limit = options.Value.MaxConsecutiveMissed;

        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            if (!await transitions.TryTransitionAsync(s, [SessionStatus.Scheduled], SessionStatus.Missed, null, reason, ct))
                throw new ConflictException(Changed);
            await audit.LogAsync(userId, "session_missed", "dialysis_session", s.Id, new { reason }, ct);

            // the last N completed-or-missed sessions of this plan (cancelled ones are ignored)
            var last = await sessions.GetPagedDescendingAsync(
                x => x.PlanId == plan.Id && (x.Status == SessionStatus.Completed || x.Status == SessionStatus.Missed),
                x => x.SessionDate, limit, null, ct);

            if (plan.Status == PlanStatus.Active && last.Count == limit && last.All(x => x.Status == SessionStatus.Missed))
            {
                plan.Status = PlanStatus.Stopped;
                await scheduler.CancelFutureAsync(plan, "Plan stopped automatically after consecutive missed sessions", ct);
                await audit.LogAsync(null, AuditActions.DialysisPlanAutoStop, "dialysis_plan", plan.Id,   // null user = system
                    new { reason = $"{limit} consecutive missed sessions" }, ct);
            }

            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return s.ToFull(placement);
    }

    // ------------------------------------------------------------------ move / cancel

    public async Task<SessionResponse> MoveAsync(Guid sessionId, MoveSessionRequest request, CancellationToken ct = default)
    {
        var s = await LoadAsync(sessionId, ct);
        var stationId = request.StationId!.Value;
        var station = await stations.GetByAsync(x => x.Id == stationId, ct)
            ?? throw new NotFoundException("Station not found.");

        if (s.Status != SessionStatus.Scheduled)
            throw new ConflictException("Only a scheduled session can be moved.");
        if (station.Id == s.StationId)
            throw new ValidationException("station_id", "The session is already on this station.");
        if (station.Status == StationStatus.Maintenance)
            throw new ValidationException("station_id", "The station is in maintenance.");
        if (!placement.IsolationMatches(s.Plan.Patient.InfectionStatus, station.Isolation))
            throw new ValidationException("station_id", "The station's isolation does not match the patient's infection status.");

        var sameSlot = await sessions.GetAllAsync(
            x => x.StationId == station.Id && x.SessionDate == s.SessionDate && x.Shift == s.Shift, cancellationToken: ct);
        if (sameSlot.Any(x => SessionRules.IsLive(x.Status)))
            throw new ConflictException("The station is not free for this date and shift.");

        var userId = await actor.GetUserIdAsync(ct);
        var fromCode = s.Station.Code;

        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            var result = await transitions.TryMoveAsync(s, station.Id, ct);
            if (result == SessionMoveResult.StationTaken) throw new ConflictException("The station is not free for this date and shift.");
            if (result == SessionMoveResult.StatusChanged) throw new ConflictException(Changed);

            s.Station = station;
            await audit.LogAsync(userId, "session_move", "dialysis_session", s.Id, new { from = fromCode, to = station.Code }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return s.ToFull(placement);
    }

    public async Task<object> CancelAsync(Guid sessionId, CancelSessionRequest request, CancellationToken ct = default)
    {
        var s = await LoadAsync(sessionId, ct);
        if (s.Status != SessionStatus.Scheduled)
            throw new ConflictException("Only a scheduled session can be cancelled.");

        var reason = request.Reason.Trim();
        if (reason.Length == 0) throw new ValidationException("reason", "A reason is required.");

        var userId = await actor.GetUserIdAsync(ct);
        await TransitionAsync(s, [SessionStatus.Scheduled], SessionStatus.Cancelled, null, reason,
            "session_cancel", userId, ct);
        return MapForRole(s);
    }

    // ------------------------------------------------------------------ helpers

    private async Task<DialysisSession> LoadAsync(Guid sessionId, CancellationToken ct) =>
        await sessions.GetByAsync(s => s.Guid == sessionId, DialysisIncludes.SessionAll, ct)
        ?? throw new NotFoundException("Dialysis session not found.");

    // Guarded status change + audit in one transaction.
    private async Task TransitionAsync(DialysisSession s, SessionStatus[] from, SessionStatus to, int? nurseId,
        string? reason, string action, int userId, CancellationToken ct)
    {
        var before = s.Status;
        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            if (!await transitions.TryTransitionAsync(s, from, to, nurseId, reason, ct))
                throw new ConflictException(Changed);
            await audit.LogAsync(userId, action, "dialysis_session", s.Id,
                new { from = before.ToString(), to = to.ToString(), reason }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);
    }

    private bool IsReceptionist =>
        string.Equals(currentUser.Role, nameof(Role.Receptionist), StringComparison.OrdinalIgnoreCase);

    // the receptionist never sees weights, blood pressure or the missed reason
    private object MapForRole(DialysisSession s) => IsReceptionist ? s.ToBrief(placement) : s.ToFull(placement);

    private static (Shift? Shift, SessionStatus? Status) ParseFilters(string? shiftText, string? statusText)
    {
        Shift? shift = null;
        SessionStatus? status = null;

        if (!string.IsNullOrWhiteSpace(shiftText))
        {
            if (!DialysisNames.TryParseShift(shiftText, out var sh))
                throw new ValidationException("shift", "shift must be morning, afternoon or evening.");
            shift = sh;
        }
        if (!string.IsNullOrWhiteSpace(statusText))
        {
            if (!DialysisNames.TryParseSessionStatus(statusText, out var st))
                throw new ValidationException("status", "status must be scheduled, in_progress, completed, missed or cancelled.");
            status = st;
        }
        return (shift, status);
    }
}