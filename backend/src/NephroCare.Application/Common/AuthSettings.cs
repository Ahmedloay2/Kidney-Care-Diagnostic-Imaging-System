using System;
using System.Collections.Generic;
using System.Text;

namespace NephroCare.Application.Common
{
    public class AuthSettings
    {
        public const string SectionName = "Auth";
        public string DefaultPassword { get; set; } = string.Empty;
    }
}
