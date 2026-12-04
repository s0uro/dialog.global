using GlucoTrack.Application.Common;
using GlucoTrack.Application.Glucose;
using GlucoTrack.Application.Nutrition;
using GlucoTrack.Application.Profiles;
using GlucoTrack.Domain.Glucose;

namespace GlucoTrack.Application.Dashboard;

/// <summary>Everything the home screen needs in one request.</summary>
public sealed record DashboardResponse(
    GlucoseUnit Unit,
    decimal TargetLow,
    decimal TargetHigh,
    string TimeZone,
    DateOnly Today,
    GlucoseReadingResponse? LatestReading,
    GlucoseStatisticsResponse TodayStatistics,
    GlucoseStatisticsResponse Last14DaysStatistics,
    DailyNutritionResponse TodayNutrition);

public sealed class DashboardService(ProfileService profiles, GlucoseService glucose, MealService meals, TimeProvider time)
{
    public async Task<DashboardResponse> GetAsync(CancellationToken cancellationToken)
    {
        var profile = await profiles.GetOrDefaultAsync(cancellationToken).ConfigureAwait(false);
        var zone = UserTime.Resolve(profile.TimeZone);
        var now = time.GetUtcNow();
        var today = UserTime.LocalDate(now, zone);
        var startOfToday = UserTime.StartOfDayUtc(today, zone);
        var startOfTomorrow = UserTime.StartOfDayUtc(today.AddDays(1), zone);

        // Readings may be dated slightly ahead of the server clock (accepted by the domain for
        // client clock skew); include them so a reading just logged is counted.
        var end = now + GlucoseReading.FutureTolerance;
        var latest = await glucose.GetLatestAsync(profile, cancellationToken).ConfigureAwait(false);
        var todayStats = await glucose.StatisticsAsync(profile, startOfToday, end < startOfTomorrow ? end : startOfTomorrow, cancellationToken).ConfigureAwait(false);
        var recentStats = await glucose.StatisticsAsync(profile, now - GlucoseService.DefaultPeriod, end, cancellationToken).ConfigureAwait(false);
        var nutrition = await meals.GetDailyTotalsAsync(new DailyNutritionRequest(today), profile, cancellationToken).ConfigureAwait(false);

        return new DashboardResponse(
            profile.GlucoseUnit,
            ProfileService.Display(profile.TargetLowMgPerDl, profile.GlucoseUnit),
            ProfileService.Display(profile.TargetHighMgPerDl, profile.GlucoseUnit),
            zone.Id,
            today,
            latest,
            todayStats,
            recentStats,
            nutrition);
    }
}
