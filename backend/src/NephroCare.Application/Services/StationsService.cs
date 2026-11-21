using Microsoft.EntityFrameworkCore;
using NephroCare.Application.DTOs.Hemodialysis;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Mappings;
using NephroCare.Application.Services.Hemodialysis;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services;

public class StationsService(
    IRepository<Station> stations,
    IRepository<DialysisSession> sessions,
    ISessionPlacementService placement,
    IClinicCalendar calendar,
    IClock clock,
    IUnitOfWork unitOfWork,
    ICurrentActor actor,
    IAuditService audit) : IStationsService
{
    private const string IsolationError = "isolation must be none, HBV or HCV.";
    private const string StatusError = "status must be available or maintenance.";
    private const string DuplicateError = "A station with this code or machine serial already exists.";

    public async Task<List<StationResponse>> GetStationsAsync(CancellationToken ct = default)
    {
        var items = await stations.GetAllAsync(cancellationToken: ct);
        return items.OrderBy(s => s.Code, StringComparer.Ordinal).Select(s => s.ToResponse()).ToList();
    }

    public async Task<StationResponse> CreateAsync(CreateStationRequest request, CancellationToken ct = default)
    {
        var code = request.Code.Trim();
        var serial = request.MachineSerial.Trim();

        var isolation = IsolationType.None;
        if (request.Isolation is not null && !DialysisNames.TryParseIsolation(request.Isolation, out isolation))
            throw new ValidationException("isolation", IsolationError);
        var status = StationStatus.Available;
        if (request.Status is not null && !DialysisNames.TryParseStationStatus(request.Status, out status))
            throw new ValidationException("status", StatusError);

        if (await stations.ExistByAsync(s => s.Code == code, ct))
            throw new ConflictException("A station with this code already exists.");
        if (await stations.ExistByAsync(s => s.MachineSerial == serial, ct))
            throw new ConflictException("A station with this machine serial already exists.");

        var station = new Station { Code = code, MachineSerial = serial, Isolation = isolation, Status = status };
        var actorId = await actor.GetUserIdAsync(ct);

        try
        {
            await unitOfWork.ExecuteInTransactionAsync(async () =>
            {
                await stations.AddAsync(station, ct);
                await unitOfWork.SaveChangesAsync(ct);                  // generates station.Id
                await audit.LogAsync(actorId, "station_create", "station", station.Id,
                    new { code, isolation = isolation.ToApiName(), status = status.ToString() }, ct);
                await unitOfWork.SaveChangesAsync(ct);
            }, ct);
        }
        catch (DbUpdateException ex) when (IsDuplicate(ex))
        {
            throw new ConflictException(DuplicateError);                // lost a race
        }

        return station.ToResponse();
    }

    public async Task<StationPatchResponse> PatchAsync(int stationId, PatchStationRequest request, CancellationToken ct = default)
    {
        var station = await stations.GetByAsync(s => s.Id == stationId, ct)
            ?? throw new NotFoundException("Station not found.");

        var changed = new List<string>();
        var oldIsolation = station.Isolation;
        var oldStatus = station.Status;

        if (request.Code is not null)
        {
            var code = request.Code.Trim();
            if (code.Length == 0) throw new ValidationException("code", "code cannot be empty.");
            if (code != station.Code)
            {
                if (await stations.ExistByAsync(s => s.Code == code && s.Id != stationId, ct))
                    throw new ConflictException("A station with this code already exists.");
                station.Code = code;
                changed.Add("code");
            }
        }

        if (request.MachineSerial is not null)
        {
            var serial = request.MachineSerial.Trim();
            if (serial.Length == 0) throw new ValidationException("machine_serial", "machine_serial cannot be empty.");
            if (serial != station.MachineSerial)
            {
                if (await stations.ExistByAsync(s => s.MachineSerial == serial && s.Id != stationId, ct))
                    throw new ConflictException("A station with this machine serial already exists.");
                station.MachineSerial = serial;
                changed.Add("machine_serial");
            }
        }

        if (request.Isolation is not null)
        {
            if (!DialysisNames.TryParseIsolation(request.Isolation, out var isolation))
                throw new ValidationException("isolation", IsolationError);
            if (isolation != station.Isolation) { station.Isolation = isolation; changed.Add("isolation"); }
        }

        if (request.Status is not null)
        {
            if (!DialysisNames.TryParseStationStatus(request.Status, out var status))
                throw new ValidationException("status", StatusError);
            if (status != station.Status) { station.Status = status; changed.Add("status"); }
        }

        var moved = new List<StationImpactItem>();
        var flagged = new List<StationImpactItem>();
        if (changed.Count == 0) return Build(station, moved, flagged);

        // only these two changes can break future sessions
        var replace = (station.Status == StationStatus.Maintenance && oldStatus != StationStatus.Maintenance)
                      || station.Isolation != oldIsolation;
        var actorId = await actor.GetUserIdAsync(ct);

        try
        {
            await unitOfWork.ExecuteInTransactionAsync(async () =>
            {
                if (replace) await ReplaceFutureSessionsAsync(station, actorId, moved, flagged, ct);
                await audit.LogAsync(actorId, "station_update", "station", station.Id,
                    new { changed, moved = moved.Count, flagged = flagged.Count }, ct);
                await unitOfWork.SaveChangesAsync(ct);
            }, ct);
        }
        catch (DbUpdateException ex) when (IsDuplicate(ex))
        {
            throw new ConflictException(DuplicateError);
        }

        return Build(station, moved, flagged);
    }

    // Future scheduled sessions on this station that no longer fit: move them where possible, list the rest as flagged.
    private async Task ReplaceFutureSessionsAsync(Station station, int actorId,
        List<StationImpactItem> moved, List<StationImpactItem> flagged, CancellationToken ct)
    {
        var today = clock.LocalToday;
        var atStation = await sessions.GetAllAsync(
            s => s.StationId == station.Id && s.Status == SessionStatus.Scheduled && s.SessionDate >= today,
            q => q.Include(s => s.Plan).ThenInclude(p => p.Patient), ct);

        var future = atStation.Where(s => !calendar.HasShiftStarted(s.SessionDate, s.Shift))
                              .OrderBy(s => s.SessionDate).ToList();
        if (future.Count == 0) return;

        var allStations = await stations.GetAllAsync(cancellationToken: ct);   // includes the edited, tracked station

        foreach (var s in future)
        {
            var infection = s.Plan.Patient.InfectionStatus;
            if (placement.GetFlags(station, infection).Count == 0) continue;   // still fine on this station

            var sameSlot = await sessions.GetAllAsync(x => x.SessionDate == s.SessionDate && x.Shift == s.Shift, cancellationToken: ct);
            var busy = sameSlot.Where(x => SessionRules.IsLive(x.Status)).Select(x => x.StationId).ToHashSet();
            var target = placement.PickStation(allStations, busy, infection, null);

            var item = new StationImpactItem
            {
                SessionId = s.Guid, PatientName = s.Plan.Patient.FullName, SessionDate = s.SessionDate, Shift = s.Shift
            };

            if (target is null)
            {
                item.Reason = "No free matching station is available for this date and shift.";
                flagged.Add(item);
                continue;
            }

            s.StationId = target.Id;
            s.Station = target;
            item.StationCode = target.Code;
            moved.Add(item);
            await audit.LogAsync(actorId, "session_auto_move", "dialysis_session", s.Id,
                new { from = station.Code, to = target.Code }, ct);
        }
    }

    private static StationPatchResponse Build(Station s, List<StationImpactItem> moved, List<StationImpactItem> flagged) => new()
    {
        Id = s.Id, Code = s.Code, MachineSerial = s.MachineSerial,
        Isolation = s.Isolation.ToApiName(), Status = s.Status,
        MovedSessions = moved, FlaggedSessions = flagged
    };

    private static bool IsDuplicate(DbUpdateException ex) =>
        ex.InnerException?.Message.Contains("duplicate key", StringComparison.OrdinalIgnoreCase) == true;
}