using System.Globalization;
using System.Text.Json;
using GlucoTrack.Domain.Common;
using GlucoTrack.Domain.Glucose;

namespace GlucoTrack.UnitTests.Domain.Glucose;

public sealed class GlucoseConcentrationTests
{
    public static TheoryData<decimal, GlucoseUnit, decimal, decimal> SharedValidVectors()
    {
        var data = new TheoryData<decimal, GlucoseUnit, decimal, decimal>();
        foreach (var vector in Fixture.RootElement.GetProperty("valid").EnumerateArray())
        {
            data.Add(
                vector.GetProperty("value").GetDecimal(),
                ParseUnit(vector.GetProperty("unit").GetString()),
                vector.GetProperty("displayMgPerDl").GetDecimal(),
                vector.GetProperty("displayMmolPerL").GetDecimal());
        }

        return data;
    }

    public static TheoryData<decimal, GlucoseUnit> SharedOutOfRangeVectors()
    {
        var data = new TheoryData<decimal, GlucoseUnit>();
        foreach (var vector in Fixture.RootElement.GetProperty("outOfRange").EnumerateArray())
        {
            data.Add(vector.GetProperty("value").GetDecimal(), ParseUnit(vector.GetProperty("unit").GetString()));
        }

        return data;
    }

    private static readonly JsonDocument Fixture = JsonDocument.Parse(
        File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Fixtures", "glucose-conversion.json")));

    [Fact]
    public void Conversion_factor_matches_shared_fixture()
    {
        var fromFixture = Fixture.RootElement.GetProperty("factorMgPerDlPerMmolPerL").GetDecimal();
        Assert.Equal(GlucoseConcentration.MgPerDlPerMmolPerL, fromFixture);
    }

    [Theory]
    [MemberData(nameof(SharedValidVectors))]
    public void Display_values_match_shared_vectors(decimal value, GlucoseUnit unit, decimal expectedMgPerDl, decimal expectedMmolPerL)
    {
        var concentration = GlucoseConcentration.Create(value, unit);

        Assert.Equal(expectedMgPerDl, concentration.ForDisplay(GlucoseUnit.MgPerDl));
        Assert.Equal(expectedMmolPerL, concentration.ForDisplay(GlucoseUnit.MmolPerL));
    }

    [Theory]
    [MemberData(nameof(SharedValidVectors))]
    public void Original_value_and_unit_are_preserved(decimal value, GlucoseUnit unit, decimal displayMgPerDl, decimal displayMmolPerL)
    {
        var concentration = GlucoseConcentration.Create(value, unit);
        var displayInRecordedUnit = unit == GlucoseUnit.MgPerDl ? displayMgPerDl : displayMmolPerL;

        // Showing a value in the unit it was recorded in never alters it beyond display rounding.
        Assert.Equal(Math.Round(value, GlucoseConcentration.DisplayDecimals(unit), MidpointRounding.AwayFromZero), displayInRecordedUnit);

        Assert.Equal(value, concentration.Value);
        Assert.Equal(unit, concentration.Unit);
        Assert.Equal(value, concentration.In(unit));
    }

    [Theory]
    [MemberData(nameof(SharedOutOfRangeVectors))]
    public void Values_outside_plausible_range_are_rejected(decimal value, GlucoseUnit unit)
    {
        var exception = Assert.Throws<DomainException>(() => GlucoseConcentration.Create(value, unit));
        Assert.Equal("glucose.value_out_of_range", exception.Code);
    }

    [Fact]
    public void Unknown_unit_is_rejected()
    {
        var exception = Assert.Throws<DomainException>(() => GlucoseConcentration.Create(100m, (GlucoseUnit)99));
        Assert.Equal("glucose.unit_invalid", exception.Code);
    }

    [Theory]
    [InlineData("100")]
    [InlineData("54")]
    [InlineData("250")]
    [InlineData("10")]
    [InlineData("1000")]
    public void Round_trip_conversion_is_stable_at_full_precision(string mgPerDl)
    {
        var original = decimal.Parse(mgPerDl, CultureInfo.InvariantCulture);
        var asMmol = GlucoseConcentration.Create(original, GlucoseUnit.MgPerDl).ToMmolPerL();
        var back = GlucoseConcentration.Create(asMmol, GlucoseUnit.MmolPerL).ToMgPerDl();

        Assert.Equal(original, Math.Round(back, 10));
    }

    [Fact]
    public void Equal_values_in_the_same_unit_are_equal()
    {
        Assert.Equal(
            GlucoseConcentration.Create(5.5m, GlucoseUnit.MmolPerL),
            GlucoseConcentration.Create(5.5m, GlucoseUnit.MmolPerL));
    }

    private static GlucoseUnit ParseUnit(string? unit) => unit switch
    {
        "mgPerDl" => GlucoseUnit.MgPerDl,
        "mmolPerL" => GlucoseUnit.MmolPerL,
        _ => throw new InvalidOperationException($"Unknown unit '{unit}' in fixture."),
    };
}
