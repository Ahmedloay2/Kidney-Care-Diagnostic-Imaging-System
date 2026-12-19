using System.ComponentModel.DataAnnotations;

namespace NephroCare.Application.DTOs.Users;

public class PatchUserRequest
{
    [StringLength(120)]
    public string? Name { get; set; }

    [StringLength(20)]
    public string? Phone { get; set; }
}
