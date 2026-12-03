using System.Reflection;
using Asp.Versioning;
using GlucoTrack.API.Contracts.System;
using Microsoft.AspNetCore.Mvc;

namespace GlucoTrack.API.Controllers.V1;

/// <summary>Non-sensitive service metadata used by clients to verify connectivity.</summary>
[ApiController]
[ApiVersion(1)]
[Microsoft.AspNetCore.Authorization.AllowAnonymous]
[Route("api/v{version:apiVersion}/system")]
[Produces("application/json")]
public sealed class SystemController(TimeProvider timeProvider) : ControllerBase
{
    private static readonly string BuildVersion =
        typeof(SystemController).Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion
            .Split('+')[0]
        ?? "unknown";

    /// <summary>Returns the service name, version, API version and current server time.</summary>
    [HttpGet("info")]
    [ProducesResponseType<SystemInfoResponse>(StatusCodes.Status200OK)]
    public ActionResult<SystemInfoResponse> GetInfo() =>
        Ok(new SystemInfoResponse(
            Service: "GlucoTrack API",
            Version: BuildVersion,
            ApiVersion: "1.0",
            ServerTimeUtc: timeProvider.GetUtcNow(),
            SupportedLanguages: ["en", "el"]));
}
