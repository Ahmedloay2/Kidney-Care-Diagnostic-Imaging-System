// Queries.cs
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;

namespace NephroCare.Application.DTOs.Users;

public record PagedResult<T>(List<T> Items, int Total);

public class PagingQuery
{
    [FromQuery(Name = "page")][Range(1, int.MaxValue)] public int Page { get; set; } = 1;
    [FromQuery(Name = "page_size")][Range(1, 100)] public int PageSize { get; set; } = 20;
}

public class UserListQuery : PagingQuery
{
    [FromQuery(Name = "role")] public string? Role { get; set; }
    [FromQuery(Name = "active")] public bool? Active { get; set; }
    [FromQuery(Name = "q")] public string? Q { get; set; }
}

public class AuditLogFilter : PagingQuery
{
    [FromQuery(Name = "user_id")] public Guid? UserId { get; set; }
    [FromQuery(Name = "action")] public string? Action { get; set; }
    [FromQuery(Name = "entity")] public string? Entity { get; set; }
    [FromQuery(Name = "entity_id")] public int? EntityId { get; set; }
    [FromQuery(Name = "from")] public DateTime? From { get; set; }
    [FromQuery(Name = "to")] public DateTime? To { get; set; }
}