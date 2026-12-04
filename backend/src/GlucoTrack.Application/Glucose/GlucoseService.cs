using GlucoTrack.Application.Abstractions;
using GlucoTrack.Application.Common;
using GlucoTrack.Application.Profiles;
using GlucoTrack.Domain.Common;
using GlucoTrack.Domain.Glucose;
using GlucoTrack.Domain.Profiles;

namespace GlucoTrack.Application.Glucose;

/// <summary>Glucose readings of the signed-in user: logging, history, statistics and daily summaries.</summary>
public sealed class GlucoseService(
    ICurrentUser currentUser,
    IGlucoseReadingRepository readings,
    ProfileService profiles,
    IUnitOfWork unitOfWork,
    TimeProvider time)
{
    public static readonly TimeSpan MaximumPeriod = TimeSpan.FromDays(90);
    public static readonly TimeSpan DefaultPeriod = TimeSpan.FromDays(14);

    public async Task<PagedResponse<GlucoseReadingResponse>> ListAsync(GlucoseReadingListRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var profile = await profiles.GetOrDefaultAsync(cancellationToken).ConfigureAwait(false);
        var filter = new GlucoseReadingFilter(request.From?.ToUniversalTime(), request.To?.ToUniversalTime(), request.Context, request.Source, request.Page, request.PageSize);
        var (items, total) = await readings.ListAsync(currentUser.UserId, filter, cancellationToken).ConfigureAwait(false);
        return new PagedResponse<GlucoseReadingResponse>([.. items.Select(r => ToResponse(r, profile))], request.Page, request.PageSize, total);
    }

    public async Task<GlucoseReadingResponse?> GetAsync(Guid id, CancellationToken cancellationToken)
    {
        var reading = await readings.FindAsync(currentUser.UserId, id, cancellationToken).ConfigureAwait(false);
        if (reading is null)
        {
            return null;
        }

        var profile = await profiles.GetOrDefaultAsync(cancellationToken).ConfigureAwait(false);
        return ToResponse(reading, profile);
    }

    public async Task<GlucoseReadingResponse> CreateAsync(SaveGlucoseReadingRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var reading = GlucoseReading.Record(
            currentUser.UserId,
            GlucoseConcentration.Create(request.Value, request.Unit),
            request.MeasuredAt,
            MeasurementSource.Manual,
            request.Context,
            request.Note,
            time.GetUtcNow());
        readings.Add(reading);
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        var profile = await profiles.GetOrDefaultAsync(cancellationToken).ConfigureAwait(false);
        return ToResponse(reading, profile);
    }

    public async Task<GlucoseReadingResponse?> UpdateAsync(Guid id, SaveGlucoseReadingRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var reading = await readings.FindAsync(currentUser.UserId, id, cancellationToken).ConfigureAwait(false);
        if (reading is null)
        {
            return null;
        }

        reading.Correct(GlucoseConcentration.Create(request.Value, request.Unit), request.MeasuredAt, request.Context, request.Note, time.GetUtcNow());
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        var profile = await profiles.GetOrDefaultAsync(cancellationToken).ConfigureAwait(false);
        return ToResponse(reading, profile);
    }

    /// <returns>False when no such reading exists for the user.</returns>
    public async Task<bool> DeleteAsync(Guid id, CancellationToken cancellationToken)
    {
        var reading = await readings.FindAsync(currentUser.UserId, id, cancellationToken).ConfigureAwait(false);
        if (reading is null)
        {
            return false;
        }

        readings.Remove(reading);
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        return true;
    }

    public async Task<GlucoseStatisticsResponse> GetStatisticsAsync(GlucosePeriodRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var profile = await profiles.GetOrDefaultAsync(cancellationToken).ConfigureAwait(false);
        var (from, to) = ResolvePeriod(request);
        return await StatisticsAsync(profile, from, to, cancellationToken).ConfigureAwait(false);
    }

    /// <summary>Per-day summaries in the user's time zone, oldest day first; days without readings are omitted.</summary>
    public async Task<DailyGlucoseSummaryResponse> GetDailySummaryAsync(GlucosePeriodRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var profile = await profiles.GetOrDefaultAsync(cancellationToken).ConfigureAwait(false);
        var zone = UserTime.Resolve(profile.TimeZone);
        var (from, to) = ResolvePeriod(request);
        var list = await readings.ListValuesInPeriodAsync(currentUser.UserId, from, to, cancellationToken).ConfigureAwait(false);
        var unit = profile.GlucoseUnit;
        var days = list
            .GroupBy(r => UserTime.LocalDate(r.MeasuredAtUtc, zone))
            .OrderBy(g => g.Key)
            .Select(g => new DailyGlucoseSummary(
                g.Key,
                g.Count(),
                ProfileService.Display(g.Average(r => r.ValueMgPerDl), unit),
                ProfileService.Display(g.Min(r => r.ValueMgPerDl), unit),
                ProfileService.Display(g.Max(r => r.ValueMgPerDl), unit),
                g.Count(r => GlucoseStatistics.Classify(r.ValueMgPerDl, profile.TargetLowMgPerDl, profile.TargetHighMgPerDl) == RangeStatus.InRange)))
            .ToList();
        return new DailyGlucoseSummaryResponse(unit, zone.Id, days);
    }

    internal async Task<GlucoseStatisticsResponse> StatisticsAsync(HealthProfile profile, DateTimeOffset fromUtc, DateTimeOffset toUtc, CancellationToken cancellationToken)
    {
        var aggregate = await readings.AggregateInPeriodAsync(
            currentUser.UserId, fromUtc, toUtc, profile.TargetLowMgPerDl, profile.TargetHighMgPerDl, cancellationToken).ConfigureAwait(false);
        return GlucoseStatistics.Calculate(
            aggregate, fromUtc, toUtc, profile.GlucoseUnit, profile.TargetLowMgPerDl, profile.TargetHighMgPerDl);
    }

    internal async Task<GlucoseReadingResponse?> GetLatestAsync(HealthProfile profile, CancellationToken cancellationToken)
    {
        var latest = await readings.FindLatestAsync(currentUser.UserId, cancellationToken).ConfigureAwait(false);
        return latest is null ? null : ToResponse(latest, profile);
    }

    private (DateTimeOffset From, DateTimeOffset To) ResolvePeriod(GlucosePeriodRequest request)
    {
        // By default the period ends "now", including readings dated slightly ahead of the server
        // clock, which the domain accepts (client clock skew); otherwise a new reading is missing.
        var to = request.To?.ToUniversalTime() ?? time.GetUtcNow() + GlucoseReading.FutureTolerance;
        var from = request.From?.ToUniversalTime() ?? to - DefaultPeriod;
        if (to <= from || to - from > MaximumPeriod)
        {
            throw new DomainException("glucose.period_invalid", "The period must end after it starts and span at most 90 days.");
        }

        return (from, to);
    }

    internal static GlucoseReadingResponse ToResponse(GlucoseReading r, HealthProfile profile) =>
        new(
            r.Id,
            r.Value,
            r.Unit,
            r.Concentration.ForDisplay(profile.GlucoseUnit),
            profile.GlucoseUnit,
            GlucoseStatistics.Classify(r.ValueMgPerDl, profile.TargetLowMgPerDl, profile.TargetHighMgPerDl),
            r.MeasuredAtUtc,
            r.Source,
            r.Context,
            r.Note,
            r.CreatedAtUtc,
            r.UpdatedAtUtc);
}
