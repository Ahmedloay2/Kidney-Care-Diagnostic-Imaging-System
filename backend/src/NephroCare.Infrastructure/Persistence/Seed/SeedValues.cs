namespace NephroCare.Infrastructure.Persistence.Seed;

/// <summary>Fixed values for HasData (seed data must be static).</summary>
public static class SeedValues
{
    public static readonly DateTime Now = new(2024, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    /// <summary>Hash of the default password for every seeded account: Password@123 (must be changed at first login).</summary>
    public const string DefaultPasswordHash = "$2y$10$7rLSvRVyTQORapkDOqmkhetjF6H9lJHngr4hJMSM2lHObJbW5EQh6";

    /// <summary>group 1 users, 2 appointments, 3 plans, 4 sessions, 5 invoice idempotency keys.</summary>
    public static Guid Id(int group, int n) => Guid.Parse($"{group:D8}-0000-0000-0000-{n:D12}");

    public static DateTime Utc(int y, int m, int d, int h = 0, int min = 0) => new(y, m, d, h, min, 0, DateTimeKind.Utc);
}
