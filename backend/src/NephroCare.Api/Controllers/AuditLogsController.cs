using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using NephroCare.Application.Common;
using NephroCare.Application.DTOs.Users;
using NephroCare.Application.Interfaces.IServices;

namespace NephroCare.Api.Controllers
{
    [ApiController]
    [Route("api/v1/audit-logs")]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public class AuditLogsController(IUsersService usersService) : ControllerBase
    {
        [HttpGet]
        [ProducesResponseType<ApiResponse<PagedResult<AuditLogResponse>>>(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
        public async Task<ActionResult<ApiResponse<PagedResult<AuditLogResponse>>>> Get(
            [FromQuery] AuditLogFilter filter, CancellationToken ct) =>
            Ok(ApiResponse<PagedResult<AuditLogResponse>>.SuccessResponse(await usersService.GetAuditLogsAsync(filter, ct)));
    }
}
