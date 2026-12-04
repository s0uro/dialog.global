using GlucoTrack.Application.Common;

namespace GlucoTrack.UnitTests.Application;

public sealed class UserTimeTests
{
    private static readonly TimeSpan Standard = TimeSpan.FromHours(-5);

    /// <summary>
    /// A zone (like America/Havana) whose daylight time ends at 01:00 local daylight time, so the
    /// clocks go back to 00:00 and midnight occurs twice on the first Sunday of November.
    /// </summary>
    private static TimeZoneInfo MidnightFallBackZone()
    {
        var rule = TimeZoneInfo.AdjustmentRule.CreateAdjustmentRule(
            new DateTime(2000, 1, 1),
            DateTime.MaxValue.Date,
            TimeSpan.FromHours(1),
            TimeZoneInfo.TransitionTime.CreateFloatingDateRule(new DateTime(1, 1, 1, 0, 0, 0), 3, 2, DayOfWeek.Sunday),
            TimeZoneInfo.TransitionTime.CreateFloatingDateRule(new DateTime(1, 1, 1, 1, 0, 0), 11, 1, DayOfWeek.Sunday));
        return TimeZoneInfo.CreateCustomTimeZone("Test/MidnightFallBack", Standard, "Test", "Test", "Test DST", [rule]);
    }

    [Fact]
    public void Start_of_day_uses_the_first_midnight_when_midnight_occurs_twice()
    {
        var zone = MidnightFallBackZone();
        var date = new DateOnly(2026, 11, 1); // first Sunday of November 2026
        Assert.True(zone.IsAmbiguousTime(date.ToDateTime(TimeOnly.MinValue)));

        var start = UserTime.StartOfDayUtc(date, zone);

        // First midnight is still daylight time (UTC-4): 04:00 UTC, not 05:00 UTC.
        Assert.Equal(new DateTimeOffset(2026, 11, 1, 4, 0, 0, TimeSpan.Zero), start);
        Assert.Equal(new DateOnly(2026, 10, 31), UserTime.LocalDate(start.AddTicks(-1), zone));
        Assert.Equal(date, UserTime.LocalDate(start, zone));
    }

    [Fact]
    public void Start_of_day_skips_a_midnight_that_does_not_exist()
    {
        var zone = MidnightFallBackZone();
        var date = new DateOnly(2026, 3, 8); // second Sunday of March 2026: 00:00 jumps to 01:00

        var start = UserTime.StartOfDayUtc(date, zone);

        Assert.Equal(new DateTimeOffset(2026, 3, 8, 5, 0, 0, TimeSpan.Zero), start);
        Assert.Equal(date, UserTime.LocalDate(start, zone));
        Assert.Equal(new DateOnly(2026, 3, 7), UserTime.LocalDate(start.AddTicks(-1), zone));
    }

    [Fact]
    public void Start_of_day_on_an_ordinary_day_is_local_midnight()
    {
        var zone = MidnightFallBackZone();
        Assert.Equal(new DateTimeOffset(2026, 1, 15, 5, 0, 0, TimeSpan.Zero), UserTime.StartOfDayUtc(new DateOnly(2026, 1, 15), zone));
        Assert.Equal(new DateTimeOffset(2026, 7, 15, 4, 0, 0, TimeSpan.Zero), UserTime.StartOfDayUtc(new DateOnly(2026, 7, 15), zone));
    }
}
