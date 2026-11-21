using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;

namespace NephroCare.Application.DTOs.Icd10;

public class Icd10SearchQuery
{
    [FromQuery(Name = "q")][StringLength(100)] public string? Q { get; set; }
}