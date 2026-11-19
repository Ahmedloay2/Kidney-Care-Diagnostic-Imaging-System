using Microsoft.Extensions.Options;
using NephroCare.Application.Common;
using NephroCare.Application.Interfaces;

namespace NephroCare.Infrastructure.Services;

public class ClinicClock : IClock
{
    private readonly TimeZoneInfo _zone;

    public ClinicClock(IOptions<ClinicSettings> options) => _zone = Resolve(options.Value.TimeZoneId);

    public DateTime UtcNow => DateTime.UtcNow;
    public DateTime LocalNow => ToLocal(UtcNow);
    public DateOnly LocalToday => DateOnly.FromDateTime(LocalNow);

    public DateTime ToLocal(DateTime utc) =>
        TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), _zone);

    public DateTime ToUtc(DateTime clinicLocal)
    {
        var local = DateTime.SpecifyKind(clinicLocal, DateTimeKind.Unspecified);
        if (_zone.IsInvalidTime(local)) local = local.AddHours(1);   // spring-forward gap
        return TimeZoneInfo.ConvertTimeToUtc(local, _zone);
    }

    // Linux (Docker) knows "Africa/Cairo"; some Windows setups only know "Egypt Standard Time".
    private static TimeZoneInfo Resolve(string id)
    {
        try { return TimeZoneInfo.FindSystemTimeZoneById(id); }
        catch (TimeZoneNotFoundException) when (id == "Africa/Cairo")
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Egypt Standard Time");
        }
    }
}