namespace GlucoTrack.Application.Common;

/// <summary>Converts between UTC instants and the user's calendar days (IANA time zones).</summary>
public static class UserTime
{
    /// <summary>Earliest calendar day accepted in requests; keeps day arithmetic within range.</summary>
    public static readonly DateOnly EarliestDate = new(1900, 1, 1);

    /// <summary>Latest calendar day accepted in requests.</summary>
    public static readonly DateOnly LatestDate = new(2100, 12, 31);

    /// <summary>Earliest instant accepted in period requests.</summary>
    public static readonly DateTimeOffset EarliestInstant = new(1900, 1, 1, 0, 0, 0, TimeSpan.Zero);

    /// <summary>Latest instant accepted in period requests.</summary>
    public static readonly DateTimeOffset LatestInstant = new(2101, 1, 1, 0, 0, 0, TimeSpan.Zero);

    /// <summary>The time zone, or UTC when the identifier is unknown on this system.</summary>
    public static TimeZoneInfo Resolve(string? timeZoneId) =>
        !string.IsNullOrWhiteSpace(timeZoneId) && TimeZoneInfo.TryFindSystemTimeZoneById(timeZoneId, out var zone)
            ? zone
            : TimeZoneInfo.Utc;

    public static bool IsKnown(string timeZoneId) =>
        !string.IsNullOrWhiteSpace(timeZoneId) && TimeZoneInfo.TryFindSystemTimeZoneById(timeZoneId, out _);

    public static DateOnly LocalDate(DateTimeOffset instant, TimeZoneInfo zone) =>
        DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(instant, zone).DateTime);

    /// <summary>The UTC instant at which the given local day starts in the zone.</summary>
    public static DateTimeOffset StartOfDayUtc(DateOnly date, TimeZoneInfo zone)
    {
        var local = date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Unspecified);

        // Midnight can be skipped by a daylight-saving change; use the first valid local time.
        while (zone.IsInvalidTime(local))
        {
            local = local.AddMinutes(30);
        }

        // Midnight can also occur twice when clocks go back at 01:00; the day starts at the first
        // occurrence (the larger, daylight offset). ConvertTimeToUtc would pick the standard
        // offset, i.e. the second occurrence, and drop the first hour of the day.
        if (zone.IsAmbiguousTime(local))
        {
            return new DateTimeOffset(local, zone.GetAmbiguousTimeOffsets(local).Max()).ToUniversalTime();
        }

        return new DateTimeOffset(TimeZoneInfo.ConvertTimeToUtc(local, zone), TimeSpan.Zero);
    }
}
