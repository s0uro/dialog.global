using FluentValidation;
using GlucoTrack.Application.Common;
using GlucoTrack.Domain.Nutrition;

namespace GlucoTrack.Application.Nutrition;

/// <summary>A food in a meal: grams for amounts and nutrients, kcal for energy.</summary>
public sealed record MealItemDto(
    string Name,
    decimal? AmountGrams,
    decimal CarbohydratesGrams,
    decimal? ProteinGrams,
    decimal? FatGrams,
    decimal? EnergyKcal);

public sealed record SaveMealRequest(DateTimeOffset EatenAt, MealType Type, string? Note, IReadOnlyList<MealItemDto> Items);

/// <summary>Totals of protein, fat and energy are null when no food in the meal has that value.</summary>
public sealed record MealResponse(
    Guid Id,
    DateTimeOffset EatenAtUtc,
    MealType Type,
    string? Note,
    IReadOnlyList<MealItemDto> Items,
    decimal TotalCarbohydratesGrams,
    decimal? TotalProteinGrams,
    decimal? TotalFatGrams,
    decimal? TotalEnergyKcal,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

public sealed record MealListRequest(DateTimeOffset? From, DateTimeOffset? To, int Page = 1, int PageSize = Paging.DefaultPageSize);

public sealed record DailyNutritionRequest(DateOnly? Date);

public sealed record DailyNutritionResponse(
    DateOnly Date,
    string TimeZone,
    int MealCount,
    decimal CarbohydratesGrams,
    decimal? ProteinGrams,
    decimal? FatGrams,
    decimal? EnergyKcal);

public sealed class MealItemDtoValidator : AbstractValidator<MealItemDto>
{
    public MealItemDtoValidator()
    {
        RuleFor(i => i.Name).NotEmpty().MaximumLength(MealItem.MaximumNameLength);
        // Stored as numeric(8,2): more decimals would be silently rounded by the database.
        RuleFor(i => i.AmountGrams).InclusiveBetween(0, MealItem.MaximumGrams).PrecisionScale(8, 2, ignoreTrailingZeros: true);
        RuleFor(i => i.CarbohydratesGrams).InclusiveBetween(0, MealItem.MaximumGrams).PrecisionScale(8, 2, ignoreTrailingZeros: true);
        RuleFor(i => i.ProteinGrams).InclusiveBetween(0, MealItem.MaximumGrams).PrecisionScale(8, 2, ignoreTrailingZeros: true);
        RuleFor(i => i.FatGrams).InclusiveBetween(0, MealItem.MaximumGrams).PrecisionScale(8, 2, ignoreTrailingZeros: true);
        RuleFor(i => i.EnergyKcal).InclusiveBetween(0, MealItem.MaximumEnergyKcal).PrecisionScale(8, 2, ignoreTrailingZeros: true);
    }
}

public sealed class SaveMealRequestValidator : AbstractValidator<SaveMealRequest>
{
    public SaveMealRequestValidator()
    {
        RuleFor(r => r.EatenAt).NotEmpty();
        RuleFor(r => r.Type).IsInEnum();
        RuleFor(r => r.Note).MaximumLength(Meal.MaximumNoteLength);
        RuleFor(r => r.Items).NotNull().Must(i => i is { Count: >= 1 and <= Meal.MaximumItems })
            .WithMessage("A meal needs between 1 and 50 foods.");
        RuleForEach(r => r.Items).NotNull().SetValidator(new MealItemDtoValidator());
    }
}

public sealed class MealListRequestValidator : AbstractValidator<MealListRequest>
{
    public MealListRequestValidator()
    {
        RuleFor(r => r.To).GreaterThan(r => r.From).When(r => r.From.HasValue && r.To.HasValue);
        this.PageRules(r => r.Page, r => r.PageSize);
    }
}

public sealed class DailyNutritionRequestValidator : AbstractValidator<DailyNutritionRequest>
{
    public DailyNutritionRequestValidator()
    {
        RuleFor(r => r.Date).InclusiveBetween(UserTime.EarliestDate, UserTime.LatestDate);
    }
}
