using GlucoTrack.Application.Glucose;
using GlucoTrack.Domain.Glucose;

namespace GlucoTrack.UnitTests.Application;

public sealed class GlucoseStatisticsTests
{
    private static readonly DateTimeOffset From = new(2026, 11, 20, 0, 0, 0, TimeSpan.Zero);
    private static readonly DateTimeOffset To = From.AddDays(14);

    [Theory]
    [InlineData(69.9, RangeStatus.Below)]
    [InlineData(70, RangeStatus.InRange)]
    [InlineData(180, RangeStatus.InRange)]
    [InlineData(180.1, RangeStatus.Above)]
    public void Classify_treats_target_bounds_as_in_range(decimal value, RangeStatus expected) =>
        Assert.Equal(expected, GlucoseStatistics.Classify(value, 70, 180));

    [Fact]
    public void Withholds_statistics_below_the_minimum_number_of_readings()
    {
        var result = GlucoseStatistics.Calculate([100, 110, 120, 130], From, To, GlucoseUnit.MgPerDl, 70, 180);
        Assert.False(result.SufficientData);
        Assert.Equal(4, result.ReadingCount);
        Assert.Null(result.Average);
        Assert.Null(result.PercentInRange);
    }

    [Fact]
    public void Calculates_mg_per_dl_statistics()
    {
        var result = GlucoseStatistics.Calculate([60, 100, 120, 140, 200], From, To, GlucoseUnit.MgPerDl, 70, 180);
        Assert.True(result.SufficientData);
        Assert.Equal(124m, result.Average);
        Assert.Equal(60m, result.Minimum);
        Assert.Equal(200m, result.Maximum);
        Assert.Equal(52m, result.StandardDeviation); // sample SD = sqrt(10720 / 4) = 51.77
        Assert.Equal(20m, result.PercentBelowRange);
        Assert.Equal(60m, result.PercentInRange);
        Assert.Equal(20m, result.PercentAboveRange);
    }

    [Fact]
    public void Converts_to_mmol_per_l_for_display()
    {
        var result = GlucoseStatistics.Calculate([90, 90, 90, 90, 90], From, To, GlucoseUnit.MmolPerL, 70, 180);
        Assert.Equal(5.0m, result.Average);
        Assert.Equal(0m, result.StandardDeviation);
        Assert.Equal(3.9m, result.TargetLow);
        Assert.Equal(10.0m, result.TargetHigh);
        Assert.Equal(100m, result.PercentInRange);
    }

    [Fact]
    public void Percentages_add_up_after_rounding_of_thirds()
    {
        var result = GlucoseStatistics.Calculate([50, 50, 100, 100, 200, 200], From, To, GlucoseUnit.MgPerDl, 70, 180);
        Assert.Equal(33.3m, result.PercentBelowRange);
        Assert.Equal(33.3m, result.PercentInRange);
        Assert.Equal(33.3m, result.PercentAboveRange);
    }
}
