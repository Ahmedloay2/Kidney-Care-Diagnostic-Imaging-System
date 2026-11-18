using NephroCare.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Text;

namespace NephroCare.Application.Mappers.Mappings;

public static class RoleExtensions
{
    public static string ToApiName(this Role role) => role.ToString().ToLowerInvariant();   // claim stays "Admin"
}