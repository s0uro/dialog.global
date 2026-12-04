using Asp.Versioning;
using GlucoTrack.Application.Dashboard;
using Microsoft.AspNetCore.Mvc;

namespace GlucoTrack.API.Controllers.V1;

/// <summary>Home-screen summary for the signed-in user.</summary>
[ApiVersion(1)]
[Route("api/v{version:apiVersion}/dashboard")]
public sealed class DashboardController(DashboardService dashboard) : ApiControllerBase
{
    [HttpGet]
    [ProducesResponseType<DashboardResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<DashboardResponse>> Get(CancellationToken cancellationToken) =>
        Ok(await dashboard.GetAsync(cancellationToken));
}
