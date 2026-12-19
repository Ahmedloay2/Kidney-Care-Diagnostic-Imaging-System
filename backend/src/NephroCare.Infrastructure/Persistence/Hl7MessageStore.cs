using Microsoft.EntityFrameworkCore;
using NephroCare.Application.Interfaces.Hl7;

namespace NephroCare.Infrastructure.Persistence;

public class Hl7MessageStore(AppDbContext context) : IHl7MessageStore
{
    public async Task LockAsync(long id, CancellationToken cancellationToken = default) =>
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"SELECT 1 FROM hl7_message WHERE id = {id} FOR UPDATE", cancellationToken);
}
