using System;
using System.Collections.Generic;
using System.Text;

namespace NephroCare.Application.Interfaces.Auth
{
    public interface ICurrentUserService
    {
        /// <summary>
        /// Gets the unique identifier of the currently authenticated user.
        /// </summary>
        public Guid UserGuid { get; }

        /// <summary>
        /// Gets the role of the currently authenticated user.
        /// </summary>
        public string? Role { get; }

        /// <summary>
        /// Checks whether the user is authenticated or not.
        /// </summary>
        public bool IsAuthenticated { get; }

        /// <summary>
        /// Checks whether the current identity possesses a specific claim type and value.
        /// </summary>
        public bool HasClaim(string type, string value);
    }
}