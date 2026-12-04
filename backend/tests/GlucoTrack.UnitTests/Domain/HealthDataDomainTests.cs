using GlucoTrack.Domain.Common;
using GlucoTrack.Domain.Glucose;
using GlucoTrack.Domain.Nutrition;
using GlucoTrack.Domain.Profiles;

namespace GlucoTrack.UnitTests.Domain;

public sealed class HealthDataDomainTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 4, 12, 0, 0, TimeSpan.Zero);
    private static readonly Guid User = Guid.CreateVersion7();

    private static GlucoseConcentration Mg(decimal value) => GlucoseConcentration.Create(value, GlucoseUnit.MgPerDl);

    [Fact]
    public void Reading_rejects_times_beyond_the_future_tolerance()
    {
        var ok = GlucoseReading.Record(User, Mg(100), Now.AddMinutes(4), MeasurementSource.Manual, MeasurementContext.Fasting, null, Now);
        Assert.Equal(100m, ok.ValueMgPerDl);

        var ex = Assert.Throws<DomainException>(() =>
            GlucoseReading.Record(User, Mg(100), Now.AddMinutes(6), MeasurementSource.Manual, MeasurementContext.Fasting, null, Now));
        Assert.Equal("glucose.measured_in_future", ex.Code);
    }

    [Fact]
    public void Reading_correction_keeps_the_source_and_sets_updated_time()
    {
        var reading = GlucoseReading.Record(User, Mg(100), Now.AddHours(-1), MeasurementSource.Imported, MeasurementContext.Unspecified, null, Now);
        reading.Correct(GlucoseConcentration.Create(6.0m, GlucoseUnit.MmolPerL), Now.AddHours(-1), MeasurementContext.BeforeMeal, "fixed", Now.AddMinutes(1));

        Assert.Equal(MeasurementSource.Imported, reading.Source);
        Assert.Equal(GlucoseUnit.MmolPerL, reading.Unit);
        Assert.Equal(Now.AddMinutes(1), reading.UpdatedAtUtc);
    }

    [Fact]
    public void Reading_requires_a_user()
    {
        Assert.Throws<ArgumentException>(() =>
            GlucoseReading.Record(Guid.Empty, Mg(100), Now, MeasurementSource.Manual, MeasurementContext.Fasting, null, Now));
    }

    [Fact]
    public void Profile_defaults_and_validates_target_range()
    {
        var profile = HealthProfile.CreateDefault(User, Now);
        Assert.Equal(70m, profile.TargetLowMgPerDl);
        Assert.Equal(180m, profile.TargetHighMgPerDl);
        Assert.Equal("UTC", profile.TimeZone);

        Assert.Equal("profile.target_range_invalid",
            Assert.Throws<DomainException>(() => profile.UpdatePreferences(GlucoseUnit.MgPerDl, 50, 180, "UTC", Now)).Code);
        Assert.Equal("profile.target_range_invalid",
            Assert.Throws<DomainException>(() => profile.UpdatePreferences(GlucoseUnit.MgPerDl, 100, 110, "UTC", Now)).Code);
        Assert.Equal("profile.target_range_invalid",
            Assert.Throws<DomainException>(() => profile.UpdatePreferences(GlucoseUnit.MgPerDl, 180, 70, "UTC", Now)).Code);

        profile.UpdatePreferences(GlucoseUnit.MmolPerL, 72, 160, "Europe/Athens", Now);
        Assert.Equal(GlucoseUnit.MmolPerL, profile.GlucoseUnit);
        Assert.Equal("Europe/Athens", profile.TimeZone);
    }

    [Fact]
    public void Profile_rejects_diagnosis_before_birth_and_future_years()
    {
        var profile = HealthProfile.CreateDefault(User, Now);
        Assert.Equal("profile.diagnosis_year_invalid",
            Assert.Throws<DomainException>(() => profile.UpdateDiabetesDetails(DiabetesType.Type1, 1990, 1995, true, false, Now)).Code);
        Assert.Equal("profile.birth_year_invalid",
            Assert.Throws<DomainException>(() => profile.UpdateDiabetesDetails(null, null, 2030, false, false, Now)).Code);

        profile.UpdateDiabetesDetails(DiabetesType.Type2, 2020, 1970, false, true, Now);
        Assert.Equal(DiabetesType.Type2, profile.DiabetesType);
    }

    [Fact]
    public void Meal_totals_sum_known_values_and_are_null_only_when_no_item_has_them()
    {
        var items = new[]
        {
            MealItem.Create("Pasta", 200, 60, 12, 3, 310),
            MealItem.Create("Apple", null, 14, null, null, null),
        };
        var meal = Meal.Log(User, Now.AddMinutes(-5), MealType.Lunch, null, items, Now);

        Assert.Equal(74m, meal.TotalCarbohydratesGrams);
        Assert.Equal(3m, meal.TotalFatGrams);
        Assert.Equal(310m, meal.TotalEnergyKcal);

        var unknown = Meal.Log(User, Now.AddMinutes(-5), MealType.Snack, null, [MealItem.Create("Toast", null, 15, null, null, null)], Now);
        Assert.Null(unknown.TotalProteinGrams);
    }

    [Fact]
    public void Meal_requires_items_and_valid_amounts()
    {
        Assert.Throws<DomainException>(() => Meal.Log(User, Now, MealType.Snack, null, Array.Empty<MealItem>(), Now));
        Assert.Throws<DomainException>(() => MealItem.Create("", null, 10, null, null, null));
        Assert.Throws<DomainException>(() => MealItem.Create("Bread", null, -1, null, null, null));
        Assert.Throws<DomainException>(() => MealItem.Create("Bread", null, 6000, null, null, null));
    }

    [Theory]
    [InlineData(3.0, 16.7)] // the limits as stated in mmol/L (16.7 mmol/L = 300.86 mg/dL)
    [InlineData(8.9, 10.0)] // 160-180 mg/dL read back in mmol/L (width 19.82 mg/dL after rounding)
    public void Preferences_accept_mmol_targets_at_the_displayed_limits(decimal low, decimal high)
    {
        var profile = HealthProfile.CreateDefault(User, Now);
        static decimal ToMg(decimal mmol) => Math.Round(mmol * GlucoseConcentration.MgPerDlPerMmolPerL, 2, MidpointRounding.AwayFromZero);

        profile.UpdatePreferences(GlucoseUnit.MmolPerL, ToMg(low), ToMg(high), "UTC", Now);

        Assert.Equal(ToMg(high), profile.TargetHighMgPerDl);
    }

    [Theory]
    [InlineData(GlucoseUnit.MmolPerL, 52.25, 180)] // 2.9 mmol/L
    [InlineData(GlucoseUnit.MmolPerL, 70, 302.66)] // 16.8 mmol/L
    [InlineData(GlucoseUnit.MmolPerL, 160.34, 178.36)] // 8.9-9.9 mmol/L
    [InlineData(GlucoseUnit.MgPerDl, 70, 300.5)]
    [InlineData(GlucoseUnit.MgPerDl, 53.9, 180)]
    public void Preferences_reject_targets_beyond_the_limits(GlucoseUnit unit, decimal lowMgPerDl, decimal highMgPerDl)
    {
        var profile = HealthProfile.CreateDefault(User, Now);
        var ex = Assert.Throws<DomainException>(() => profile.UpdatePreferences(unit, lowMgPerDl, highMgPerDl, "UTC", Now));
        Assert.Equal("profile.target_range_invalid", ex.Code);
    }
}
