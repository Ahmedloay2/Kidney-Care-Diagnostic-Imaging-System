using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using NephroCare.Application.Interfaces.Hl7;
using NephroCare.Domain.Enums;
using NephroCare.Infrastructure.Persistence;

namespace NephroCare.Infrastructure.Services.Hl7;

/// <summary>
/// HL7-06 sender: sends each pending outbound message once, oldest first, and stores the outcome.
/// AA -> processed; AE, AR, no ACK or unreachable endpoint -> error with the reason. Error rows are never
/// picked up again (no automatic retry); an admin resends them.
/// </summary>
public class Hl7OutboxDispatcher(AppDbContext context, IHl7Sender sender, ILogger<Hl7OutboxDispatcher> logger)
{
    public async Task<int> DispatchPendingAsync(int batchSize, CancellationToken ct)
    {
        var pending = await context.Hl7Messages.AsNoTracking()
            .Where(m => m.Direction == Hl7Direction.Outbound && m.ProcessingStatus == Hl7ProcessingStatus.Pending)
            .OrderBy(m => m.Id)
            .Take(batchSize)
            .Select(m => new { m.Id, m.MessageControlId, m.MessageType, m.RawPayload })
            .ToListAsync(ct);

        foreach (var message in pending)
        {
            var result = await sender.SendAsync(message.RawPayload, ct);
            var status = result.Accepted ? Hl7ProcessingStatus.Processed : Hl7ProcessingStatus.Error;
            var now = DateTime.UtcNow;                              // ExecuteUpdate skips the UpdatedAt stamping

            // guarded: only a row that is still pending is updated
            await context.Hl7Messages
                .Where(m => m.Id == message.Id && m.ProcessingStatus == Hl7ProcessingStatus.Pending)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(m => m.ProcessingStatus, status)
                    .SetProperty(m => m.AckCode, result.AckCode)
                    .SetProperty(m => m.ErrorDetail, result.Error)
                    .SetProperty(m => m.UpdatedAt, now), ct);

            if (result.Accepted)
                logger.LogInformation("HL7 {Type} {ControlId} delivered (AA)", message.MessageType, message.MessageControlId);
            else
                logger.LogWarning("HL7 {Type} {ControlId} failed: {Reason}", message.MessageType, message.MessageControlId, result.Error);
        }

        return pending.Count;
    }
}
