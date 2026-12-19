using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.DTOs.Users;     // PagingQuery

namespace NephroCare.Application.DTOs.Appointments;

public class AppointmentListQuery : PagingQuery
{
    [FromQuery(Name = "date")] public DateOnly? Date { get; set; }      // clinic-local day
    [FromQuery(Name = "doctor")] public Guid? Doctor { get; set; }      // doctor's user uuid
    [FromQuery(Name = "status")] public string? Status { get; set; }    // booked | checked_in | completed | cancelled | no_show
    [FromQuery(Name = "patient")] public Guid? Patient { get; set; }    // patient's user uuid
}