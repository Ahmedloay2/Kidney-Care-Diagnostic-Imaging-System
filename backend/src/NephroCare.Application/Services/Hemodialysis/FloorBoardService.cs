using Microsoft.EntityFrameworkCore;
using NephroCare.Application.DTOs.Hemodialysis;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Application.Mappers.Interfaces;
using NephroCare.Application.Mappers.Mappings;
using NephroCare.Application.Services.Hemodialysis;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services;

public class FloorBoardService(
    IRepository<Station> stations,
    IRepository<DialysisSession> sessions,
    ISessionPlacementService placement,
    IClock clock,
    IDialysisMapper dialysisMapper) : IFloorBoardService
{
    private static readonly Shift[] Shifts = [Shift.Morning, Shift.Afternoon, Shift.Evening];

    public async Task<FloorBoardResponse> GetAsync(DateQuery query, CancellationToken ct = default)
    {
        var date = query.Date ?? clock.LocalToday;

        var allStations = (await stations.GetAllAsync(cancellationToken: ct))
            .OrderBy(s => s.Code, StringComparer.Ordinal).ToList();

        // cancelled sessions are hidden
        var day = await sessions.GetAllAsync(
            s => s.SessionDate == date && s.Status != SessionStatus.Cancelled,
            q => q.Include(s => s.Plan).ThenInclude(p => p.Patient).ThenInclude(pt => pt.User), ct);

        var board = new FloorBoardResponse { Date = date };
        foreach (var shift in Shifts)
        {
            var shiftBlock = new FloorShiftResponse { Shift = shift };
            foreach (var station in allStations)
            {
                // a live session wins over a missed one that is still on the same station and shift
                var session = day.Where(s => s.StationId == station.Id && s.Shift == shift)
                                 .OrderByDescending(s => SessionRules.IsLive(s.Status)).FirstOrDefault();

                shiftBlock.Stations.Add(new FloorStationResponse
                {
                    StationId = station.Id,
                    Code = station.Code,
                    MachineSerial = station.MachineSerial,
                    Isolation = station.Isolation.ToApiName(),
                    StationStatus = station.Status,
                    Session = session is null ? null : new FloorSessionResponse
                    {
                        Id = session.Guid,
                        PlanId = session.Plan.Guid,
                        Patient = dialysisMapper.ToSessionPatient(session.Plan.Patient),
                        Status = session.Status,
                        IsMakeup = !placement.IsPatternDay(session.Plan.DayPattern, session.SessionDate),
                        Flags = session.Status == SessionStatus.Scheduled
                            ? placement.GetFlags(station, session.Plan.Patient.InfectionStatus).ToList() : []
                    }
                });
            }
            board.Shifts.Add(shiftBlock);
        }
        return board;
    }
}