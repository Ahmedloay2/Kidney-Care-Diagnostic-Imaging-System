using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;
using NephroCare.Application.DTOs.Hl7;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Exceptions;
using NephroCare.Application.Interfaces;
using NephroCare.Application.Interfaces.Hl7;
using NephroCare.Application.Interfaces.IServices;
using NephroCare.Application.Interfaces.Repositories;
using NephroCare.Domain.Entities;
using NephroCare.Domain.Enums;

namespace NephroCare.Application.Services;

public partial class Hl7MessagesService(
    IRepository<Hl7Message> messages,
    IHl7MessageStore store,
    IHl7Sender sender,
    IClock clock,
    IUnitOfWork unitOfWork,
    ICurrentActor actor,
    IAuditService audit) : IHl7MessagesService
{
    private static readonly Func<IQueryable<Hl7Message>, IIncludableQueryable<Hl7Message, object>> WithPatient =
        q => q.Include(m => m.Patient!).ThenInclude(p => p.User);

    [GeneratedRegex(@"^[A-Z0-9]{3}(\^[A-Z0-9]{3})?$")]
    private static partial Regex TypePattern();

    public async Task<PagedResult<Hl7MessageResponse>> ListAsync(Hl7MessageListQuery query, CancellationToken ct = default)
    {
        var errors = new Dictionary<string, string[]>();

        string? exactType = null, typePrefix = null;
        if (!string.IsNullOrWhiteSpace(query.Type))
        {
            var type = query.Type.Trim().ToUpperInvariant();
            if (!TypePattern().IsMatch(type))
                errors["type"] = ["Type must look like ADT^A04, or ORU / SIU for every trigger of that type."];
            else if (type.Contains('^')) exactType = type;
            else typePrefix = type + "^";
        }

        Hl7Direction? direction = null;
        if (!string.IsNullOrWhiteSpace(query.Direction))
        {
            if (TryParseEnum<Hl7Direction>(query.Direction, out var d)) direction = d;
            else errors["direction"] = ["Direction must be inbound or outbound."];
        }

        Hl7ProcessingStatus? status = null;
        if (!string.IsNullOrWhiteSpace(query.Status))
        {
            if (TryParseEnum<Hl7ProcessingStatus>(query.Status, out var s)) status = s;
            else errors["status"] = ["Status must be pending, received, processed or error."];
        }

        if (errors.Count > 0) throw new ValidationException(errors);

        DateTime? from = null, to = null;
        if (query.Date is DateOnly day)                                // the clinic day, in UTC
        {
            from = clock.ToUtc(day.ToDateTime(TimeOnly.MinValue));
            to = clock.ToUtc(day.AddDays(1).ToDateTime(TimeOnly.MinValue));
        }

        var (items, total) = await messages.GetPageAsync(
            m => (exactType == null || m.MessageType == exactType)
                 && (typePrefix == null || m.MessageType.StartsWith(typePrefix))
                 && (direction == null || m.Direction == direction)
                 && (status == null || m.ProcessingStatus == status)
                 && (from == null || (m.CreatedAt >= from && m.CreatedAt < to)),
            q => q.OrderByDescending(m => m.CreatedAt).ThenByDescending(m => m.Id),
            query.Page, query.PageSize, WithPatient, ct);

        return new PagedResult<Hl7MessageResponse>(items.Select(m => Fill(new Hl7MessageResponse(), m)).ToList(), total);
    }

    public async Task<Hl7MessageDetailResponse> GetAsync(long id, CancellationToken ct = default)
    {
        var message = await messages.GetByAsync(m => m.Id == id, WithPatient, ct)
            ?? throw new NotFoundException("HL7 message not found.");
        return ToDetail(message);
    }

    public async Task<Hl7MessageDetailResponse> ResendAsync(long id, CancellationToken ct = default)
    {
        var actorId = await actor.GetUserIdAsync(ct);
        Hl7Message? message = null;

        // The row lock makes two admins clicking resend at once send the message only once:
        // the second one waits, then sees the new status and gets 409.
        await unitOfWork.ExecuteInTransactionAsync(async () =>
        {
            await store.LockAsync(id, ct);
            message = await messages.GetByAsync(m => m.Id == id, WithPatient, ct)
                ?? throw new NotFoundException("HL7 message not found.");

            if (message.Direction != Hl7Direction.Outbound)
                throw new ConflictException("Only outbound messages can be resent.");
            if (message.ProcessingStatus != Hl7ProcessingStatus.Error)
                throw new ConflictException(
                    $"The message is {message.ProcessingStatus.ToString().ToLowerInvariant()}; only a message in error can be resent.");

            var previousError = message.ErrorDetail;
            var result = await sender.SendAsync(message.RawPayload, ct);

            message.AckCode = result.AckCode;
            message.ProcessingStatus = result.Accepted ? Hl7ProcessingStatus.Processed : Hl7ProcessingStatus.Error;
            message.ErrorDetail = result.Accepted ? null : result.Error;

            await audit.LogAsync(actorId, "hl7_resend", "hl7_message", checked((int)message.Id), new
            {
                message_control_id = message.MessageControlId,
                previous_error = previousError,
                ack_code = result.AckCode?.ToString(),
                processing_status = message.ProcessingStatus.ToString().ToLowerInvariant(),
            }, ct);
            await unitOfWork.SaveChangesAsync(ct);
        }, ct);

        return ToDetail(message!);
    }

    private static Hl7MessageDetailResponse ToDetail(Hl7Message m)
    {
        var detail = Fill(new Hl7MessageDetailResponse(), m);
        detail.RawPayload = m.RawPayload;
        return detail;
    }

    private static T Fill<T>(T r, Hl7Message m) where T : Hl7MessageResponse
    {
        r.Id = m.Id;
        r.MessageControlId = m.MessageControlId;
        r.MessageType = m.MessageType;
        r.Direction = m.Direction;
        r.ProcessingStatus = m.ProcessingStatus;
        r.AckCode = m.AckCode?.ToString();
        r.ErrorDetail = m.ErrorDetail;
        r.Patient = m.Patient is null ? null : new Hl7PatientRef(m.Patient.User.Guid, m.Patient.FullName);
        r.CreatedAt = m.CreatedAt;
        r.UpdatedAt = m.UpdatedAt;
        return r;
    }

    private static bool TryParseEnum<T>(string value, out T result) where T : struct, Enum =>
        Enum.TryParse(value.Trim(), ignoreCase: true, out result) && Enum.IsDefined(result);
}
