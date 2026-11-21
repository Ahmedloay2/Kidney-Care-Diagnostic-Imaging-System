using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;

namespace NephroCare.Application.DTOs.Doctors;

public class SlotsQuery
{
    [FromQuery(Name = "date")][Required] public DateOnly? Date { get; set; }
}