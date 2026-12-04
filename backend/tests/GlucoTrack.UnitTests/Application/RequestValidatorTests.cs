using GlucoTrack.Application.Glucose;
using GlucoTrack.Application.Nutrition;
using GlucoTrack.Application.Profiles;
using GlucoTrack.Domain.Glucose;
using GlucoTrack.Domain.Nutrition;

namespace GlucoTrack.UnitTests.Application;

public sealed class RequestValidatorTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 4, 12, 0, 0, TimeSpan.Zero);

    private static SaveMealRequest Meal(params MealItemDto?[] items) => new(Now, MealType.Lunch, null, items!);

    [Theory]
    [InlineData(1, true)]
    [InlineData(100_000, true)]
    [InlineData(100_001, false)]
    [InlineData(int.MaxValue, false)] // (page - 1) * pageSize would overflow
    public void Page_number_is_bounded(int page, bool valid)
    {
        Assert.Equal(valid, new GlucoseReadingListRequestValidator().Validate(new GlucoseReadingListRequest(null, null, null, null, page, 100)).IsValid);
        Assert.Equal(valid, new MealListRequestValidator().Validate(new MealListRequest(null, null, page, 100)).IsValid);
    }

    [Fact]
    public void Meal_with_a_null_item_is_invalid()
    {
        var result = new SaveMealRequestValidator().Validate(Meal(new MealItemDto("Bread", null, 20, null, null, null), null));
        Assert.False(result.IsValid);
    }

    [Theory]
    [InlineData(12.34, true)]
    [InlineData(5000, true)]
    [InlineData(12.345, false)] // would be rounded silently by numeric(8,2)
    public void Meal_item_nutrients_have_at_most_two_decimals(decimal carbs, bool valid)
    {
        Assert.Equal(valid, new SaveMealRequestValidator().Validate(Meal(new MealItemDto("Bread", carbs, carbs, carbs, carbs, carbs))).IsValid);
    }

    [Theory]
    [InlineData("2026-12-04", true)]
    [InlineData("9999-12-31", false)] // date.AddDays(1) would overflow
    [InlineData("0001-01-01", false)]
    public void Daily_nutrition_date_is_bounded(string date, bool valid) =>
        Assert.Equal(valid, new DailyNutritionRequestValidator().Validate(new DailyNutritionRequest(DateOnly.Parse(date, System.Globalization.CultureInfo.InvariantCulture))).IsValid);

    [Fact]
    public void Daily_nutrition_date_is_optional() =>
        Assert.True(new DailyNutritionRequestValidator().Validate(new DailyNutritionRequest(null)).IsValid);

    [Fact]
    public void Period_bounds_are_checked_when_only_one_end_is_given()
    {
        var validator = new GlucosePeriodRequestValidator();
        Assert.True(validator.Validate(new GlucosePeriodRequest(null, Now)).IsValid);
        Assert.False(validator.Validate(new GlucosePeriodRequest(null, DateTimeOffset.MinValue)).IsValid); // to - 14 days would overflow
        Assert.False(validator.Validate(new GlucosePeriodRequest(DateTimeOffset.MaxValue, null)).IsValid);
    }

    [Fact]
    public void Preference_targets_are_bounded_before_unit_conversion()
    {
        var validator = new UpdatePreferencesRequestValidator();
        Assert.True(validator.Validate(new UpdatePreferencesRequest(GlucoseUnit.MmolPerL, 3.9m, 10m, "UTC")).IsValid);
        Assert.False(validator.Validate(new UpdatePreferencesRequest(GlucoseUnit.MmolPerL, 1m, decimal.MaxValue, "UTC")).IsValid);
    }
}
