using GlucoTrack.Application.Abstractions;
using GlucoTrack.Application.Profiles;
using GlucoTrack.Domain.Glucose;

namespace GlucoTrack.Application.Glucose;

/// <summary>Pure calculations over readings (mg/dL in, display unit out). No clinical estimates.</summary>
public static class GlucoseStatistics
{
    /// <summary>Fewer readings than this do not describe a period; statistics are withheld.</summary>
    public const int MinimumReadings = 5;

    public static RangeStatus Classify(decimal mgPerDl, decimal targetLowMgPerDl, decimal targetHighMgPerDl) =>
        mgPerDl < targetLowMgPerDl ? RangeStatus.Below
        : mgPerDl > targetHighMgPerDl ? RangeStatus.Above
        : RangeStatus.InRange;

    /// <summary>Statistics from individual values (mg/dL).</summary>
    public static GlucoseStatisticsResponse Calculate(
        IReadOnlyCollection<decimal> valuesMgPerDl,
        DateTimeOffset fromUtc,
        DateTimeOffset toUtc,
        GlucoseUnit unit,
        decimal targetLowMgPerDl,
        decimal targetHighMgPerDl)
    {
        ArgumentNullException.ThrowIfNull(valuesMgPerDl);
        return Calculate(Aggregate(valuesMgPerDl, targetLowMgPerDl, targetHighMgPerDl), fromUtc, toUtc, unit, targetLowMgPerDl, targetHighMgPerDl);
    }

    /// <summary>The sufficient statistics of a set of values, as the database computes them.</summary>
    public static GlucoseAggregate Aggregate(IReadOnlyCollection<decimal> valuesMgPerDl, decimal targetLowMgPerDl, decimal targetHighMgPerDl)
    {
        ArgumentNullException.ThrowIfNull(valuesMgPerDl);
        return valuesMgPerDl.Count == 0
            ? GlucoseAggregate.Empty
            : new GlucoseAggregate(
                valuesMgPerDl.Count,
                valuesMgPerDl.Sum(),
                valuesMgPerDl.Sum(v => v * v),
                valuesMgPerDl.Min(),
                valuesMgPerDl.Max(),
                valuesMgPerDl.Count(v => Classify(v, targetLowMgPerDl, targetHighMgPerDl) == RangeStatus.Below),
                valuesMgPerDl.Count(v => Classify(v, targetLowMgPerDl, targetHighMgPerDl) == RangeStatus.Above));
    }

    /// <summary>Statistics from sufficient statistics (count, sum, sum of squares, extremes, counts).</summary>
    public static GlucoseStatisticsResponse Calculate(
        GlucoseAggregate aggregate,
        DateTimeOffset fromUtc,
        DateTimeOffset toUtc,
        GlucoseUnit unit,
        decimal targetLowMgPerDl,
        decimal targetHighMgPerDl)
    {
        ArgumentNullException.ThrowIfNull(aggregate);
        var count = aggregate.Count;
        var low = ProfileService.Display(targetLowMgPerDl, unit);
        var high = ProfileService.Display(targetHighMgPerDl, unit);
        if (count < MinimumReadings)
        {
            return new GlucoseStatisticsResponse(fromUtc, toUtc, unit, low, high, count, MinimumReadings, false,
                null, null, null, null, null, null, null);
        }

        var average = aggregate.Sum / count;
        // Sample variance from the sums; exact in decimal arithmetic. Clamp tiny negative rounding.
        var variance = Math.Max(0m, (aggregate.SumOfSquares - (aggregate.Sum * aggregate.Sum / count)) / (count - 1));
        var sd = (decimal)Math.Sqrt((double)variance);

        decimal Percent(int n) => Math.Round(100m * n / count, 1, MidpointRounding.AwayFromZero);
        decimal SdDisplay() => unit == GlucoseUnit.MmolPerL
            ? Math.Round(sd / GlucoseConcentration.MgPerDlPerMmolPerL, 1, MidpointRounding.AwayFromZero)
            : Math.Round(sd, 0, MidpointRounding.AwayFromZero);

        return new GlucoseStatisticsResponse(
            fromUtc, toUtc, unit, low, high, count, MinimumReadings, true,
            ProfileService.Display(average, unit),
            ProfileService.Display(aggregate.Minimum, unit),
            ProfileService.Display(aggregate.Maximum, unit),
            SdDisplay(),
            Percent(aggregate.BelowCount),
            Percent(count - aggregate.BelowCount - aggregate.AboveCount),
            Percent(aggregate.AboveCount));
    }
}
