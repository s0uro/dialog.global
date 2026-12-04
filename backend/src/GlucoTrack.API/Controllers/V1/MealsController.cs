using Asp.Versioning;
using GlucoTrack.Application.Common;
using GlucoTrack.Application.Nutrition;
using Microsoft.AspNetCore.Mvc;

namespace GlucoTrack.API.Controllers.V1;

/// <summary>The signed-in user's meals. Records of other users are reported as not found.</summary>
[ApiVersion(1)]
[Route("api/v{version:apiVersion}/meals")]
public sealed class MealsController(MealService meals) : ApiControllerBase
{
    [HttpGet]
    [ProducesResponseType<PagedResponse<MealResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<PagedResponse<MealResponse>>> List([FromQuery] MealListRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        return Ok(await meals.ListAsync(request, cancellationToken));
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType<MealResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<MealResponse>> Get(Guid id, CancellationToken cancellationToken) =>
        await meals.GetAsync(id, cancellationToken) is { } meal ? Ok(meal) : NotFound();

    [HttpPost]
    [ProducesResponseType<MealResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<MealResponse>> Create(SaveMealRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var meal = await meals.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = meal.Id, version = "1" }, meal);
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType<MealResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<MealResponse>> Update(Guid id, SaveMealRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        return await meals.UpdateAsync(id, request, cancellationToken) is { } meal ? Ok(meal) : NotFound();
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult> Delete(Guid id, CancellationToken cancellationToken) =>
        await meals.DeleteAsync(id, cancellationToken) ? NoContent() : NotFound();

    /// <summary>Nutrient totals for one day in the user's time zone (default: today).</summary>
    [HttpGet("daily-totals")]
    [ProducesResponseType<DailyNutritionResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<DailyNutritionResponse>> DailyTotals([FromQuery] DailyNutritionRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        return Ok(await meals.GetDailyTotalsAsync(request, cancellationToken));
    }
}
