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

    public static GlucoseStatisticsResponse Calculate(
        IReadOnlyCollection<decimal> valuesMgPerDl,
        DateTimeOffset fromUtc,
        DateTimeOffset toUtc,
        GlucoseUnit unit,
        decimal targetLowMgPerDl,
        decimal targetHighMgPerDl)
    {
        ArgumentNullException.ThrowIfNull(valuesMgPerDl);
        var count = valuesMgPerDl.Count;
        var low = ProfileService.Display(targetLowMgPerDl, unit);
        var high = ProfileService.Display(targetHighMgPerDl, unit);
        if (count < MinimumReadings)
        {
            return new GlucoseStatisticsResponse(fromUtc, toUtc, unit, low, high, count, MinimumReadings, false,
                null, null, null, null, null, null, null);
        }

        var average = valuesMgPerDl.Average();
        var variance = valuesMgPerDl.Sum(v => (v - average) * (v - average)) / (count - 1);
        var sd = (decimal)Math.Sqrt((double)variance);
        var below = valuesMgPerDl.Count(v => Classify(v, targetLowMgPerDl, targetHighMgPerDl) == RangeStatus.Below);
        var above = valuesMgPerDl.Count(v => Classify(v, targetLowMgPerDl, targetHighMgPerDl) == RangeStatus.Above);

        decimal Percent(int n) => Math.Round(100m * n / count, 1, MidpointRounding.AwayFromZero);
        decimal SdDisplay() => unit == GlucoseUnit.MmolPerL
            ? Math.Round(sd / GlucoseConcentration.MgPerDlPerMmolPerL, 1, MidpointRounding.AwayFromZero)
            : Math.Round(sd, 0, MidpointRounding.AwayFromZero);

        return new GlucoseStatisticsResponse(
            fromUtc, toUtc, unit, low, high, count, MinimumReadings, true,
            ProfileService.Display(average, unit),
            ProfileService.Display(valuesMgPerDl.Min(), unit),
            ProfileService.Display(valuesMgPerDl.Max(), unit),
            SdDisplay(),
            Percent(below),
            Percent(count - below - above),
            Percent(above));
    }
}
