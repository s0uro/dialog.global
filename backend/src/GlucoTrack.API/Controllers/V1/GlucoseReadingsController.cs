using Asp.Versioning;
using GlucoTrack.Application.Common;
using GlucoTrack.Application.Glucose;
using Microsoft.AspNetCore.Mvc;

namespace GlucoTrack.API.Controllers.V1;

/// <summary>The signed-in user's glucose readings. Records of other users are reported as not found.</summary>
[ApiVersion(1)]
[Route("api/v{version:apiVersion}/glucose-readings")]
public sealed class GlucoseReadingsController(GlucoseService glucose) : ApiControllerBase
{
    /// <summary>Readings, newest first. Times are inclusive from, exclusive to.</summary>
    [HttpGet]
    [ProducesResponseType<PagedResponse<GlucoseReadingResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<PagedResponse<GlucoseReadingResponse>>> List([FromQuery] GlucoseReadingListRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        return Ok(await glucose.ListAsync(request, cancellationToken));
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType<GlucoseReadingResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<GlucoseReadingResponse>> Get(Guid id, CancellationToken cancellationToken) =>
        await glucose.GetAsync(id, cancellationToken) is { } reading ? Ok(reading) : NotFound();

    /// <summary>Logs a manual reading.</summary>
    [HttpPost]
    [ProducesResponseType<GlucoseReadingResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<GlucoseReadingResponse>> Create(SaveGlucoseReadingRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var reading = await glucose.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = reading.Id, version = "1" }, reading);
    }

    /// <summary>Corrects a reading's value, time, context or note (the source cannot change).</summary>
    [HttpPut("{id:guid}")]
    [ProducesResponseType<GlucoseReadingResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<GlucoseReadingResponse>> Update(Guid id, SaveGlucoseReadingRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        return await glucose.UpdateAsync(id, request, cancellationToken) is { } reading ? Ok(reading) : NotFound();
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult> Delete(Guid id, CancellationToken cancellationToken) =>
        await glucose.DeleteAsync(id, cancellationToken) ? NoContent() : NotFound();

    /// <summary>Descriptive statistics for a period (default: last 14 days, at most 90 days).</summary>
    [HttpGet("statistics")]
    [ProducesResponseType<GlucoseStatisticsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<GlucoseStatisticsResponse>> Statistics([FromQuery] GlucosePeriodRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        return Ok(await glucose.GetStatisticsAsync(request, cancellationToken));
    }

    /// <summary>Per-day summaries in the user's time zone (for charts).</summary>
    [HttpGet("daily-summary")]
    [ProducesResponseType<DailyGlucoseSummaryResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<DailyGlucoseSummaryResponse>> DailySummary([FromQuery] GlucosePeriodRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        return Ok(await glucose.GetDailySummaryAsync(request, cancellationToken));
    }
}
