using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services.Hemodialysis;

public static class SessionRules
{
    /// <summary>Same rule as the ux_session_station_date_shift_live index: these statuses hold the station.</summary>
    public static bool IsLive(SessionStatus s) => s is SessionStatus.Scheduled or SessionStatus.InProgress or SessionStatus.Completed;
}