namespace NephroCare.Application.Interfaces.Hl7;

/// <summary>Database-level pieces of the HL7 monitor.</summary>
public interface IHl7MessageStore
{
    /// <summary>Locks one hl7_message row (SELECT ... FOR UPDATE) until the current transaction ends.</summary>
    Task LockAsync(long id, CancellationToken cancellationToken = default);
}
