using Asp.Versioning;
using GlucoTrack.Application.Consents;
using GlucoTrack.Application.Profiles;
using Microsoft.AspNetCore.Mvc;

namespace GlucoTrack.API.Controllers.V1;

/// <summary>The signed-in user's diabetes profile, display preferences and consents.</summary>
[ApiVersion(1)]
[Route("api/v{version:apiVersion}/users/me")]
public sealed class ProfileController(ProfileService profiles, ConsentService consents) : ApiControllerBase
{
    [HttpGet("health-profile")]
    [ProducesResponseType<HealthProfileResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<HealthProfileResponse>> GetHealthProfile(CancellationToken cancellationToken) =>
        Ok(await profiles.GetHealthProfileAsync(cancellationToken));

    [HttpPut("health-profile")]
    [ProducesResponseType<HealthProfileResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<HealthProfileResponse>> UpdateHealthProfile(UpdateHealthProfileRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        return Ok(await profiles.UpdateHealthProfileAsync(request, cancellationToken));
    }

    [HttpGet("preferences")]
    [ProducesResponseType<PreferencesResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<PreferencesResponse>> GetPreferences(CancellationToken cancellationToken) =>
        Ok(await profiles.GetPreferencesAsync(cancellationToken));

    [HttpPut("preferences")]
    [ProducesResponseType<PreferencesResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<PreferencesResponse>> UpdatePreferences(UpdatePreferencesRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        return Ok(await profiles.UpdatePreferencesAsync(request, cancellationToken));
    }

    /// <summary>The latest decision for each consent type.</summary>
    [HttpGet("consents")]
    [ProducesResponseType<IReadOnlyList<ConsentResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ConsentResponse>>> GetConsents(CancellationToken cancellationToken) =>
        Ok(await consents.GetCurrentAsync(cancellationToken));

    /// <summary>Every consent decision, newest first.</summary>
    [HttpGet("consents/history")]
    [ProducesResponseType<IReadOnlyList<ConsentResponse>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ConsentResponse>>> GetConsentHistory(CancellationToken cancellationToken) =>
        Ok(await consents.GetHistoryAsync(cancellationToken));

    /// <summary>Records a decision (grant or withdrawal). Decisions are never edited or deleted.</summary>
    [HttpPost("consents")]
    [ProducesResponseType<ConsentResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ConsentResponse>> RecordConsent(RecordConsentRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var response = await consents.RecordAsync(request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, response);
    }
}
