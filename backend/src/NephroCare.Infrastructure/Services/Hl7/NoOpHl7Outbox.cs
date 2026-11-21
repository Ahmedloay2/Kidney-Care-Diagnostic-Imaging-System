using Microsoft.Extensions.Logging;
using NephroCare.Application.Interfaces;

namespace NephroCare.Infrastructure.Services.Hl7;

/// <summary>Temporary stub: only logs. Replace with the real outbox when the HL7 module lands.</summary>
public class NoOpHl7Outbox(ILogger<NoOpHl7Outbox> logger) : IHl7Outbox
{
    public Task EnqueueAsync(AppointmentHl7Event message, CancellationToken cancellationToken = default)
    {
        logger.LogInformation("HL7 outbox stub: {Type} for appointment {Guid}", message.MessageType, message.AppointmentGuid);
        return Task.CompletedTask;
    }

    public Task EnqueueAsync(ReportHl7Event message, CancellationToken cancellationToken = default)
    {
        logger.LogInformation("HL7 outbox stub: {Type} for report {Guid}", message.MessageType, message.ReportGuid);
        return Task.CompletedTask;
    }
}