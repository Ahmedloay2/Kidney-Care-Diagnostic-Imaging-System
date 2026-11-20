using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.DTOs.Users;

namespace NephroCare.Application.DTOs.Patients;

public class PatientListQuery : PagingQuery
{
    /// <summary>Exact national ID, phone (any accepted format) or part of the name.</summary>
    [FromQuery(Name = "q")] public string? Q { get; set; }
}
