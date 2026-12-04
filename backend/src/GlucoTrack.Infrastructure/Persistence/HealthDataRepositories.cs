using GlucoTrack.Application.Abstractions;
using GlucoTrack.Domain.Consents;
using GlucoTrack.Domain.Glucose;
using GlucoTrack.Domain.Nutrition;
using GlucoTrack.Domain.Profiles;
using Microsoft.EntityFrameworkCore;

namespace GlucoTrack.Infrastructure.Persistence;

// Every query is filtered by the owner's user id first.

internal sealed class UnitOfWork(GlucoTrackDbContext db) : IUnitOfWork
{
    public Task SaveChangesAsync(CancellationToken cancellationToken) => db.SaveChangesAsync(cancellationToken);
}

internal sealed class HealthProfileRepository(GlucoTrackDbContext db) : IHealthProfileRepository
{
    public Task<HealthProfile?> FindAsync(Guid userId, CancellationToken cancellationToken) =>
        db.HealthProfiles.FirstOrDefaultAsync(p => p.UserId == userId, cancellationToken);

    public void Add(HealthProfile profile) => db.HealthProfiles.Add(profile);
}

internal sealed class ConsentRepository(GlucoTrackDbContext db) : IConsentRepository
{
    public async Task<IReadOnlyList<ConsentRecord>> ListAsync(Guid userId, CancellationToken cancellationToken) =>
        await db.ConsentRecords.AsNoTracking()
            .Where(c => c.UserId == userId)
            .OrderByDescending(c => c.RecordedAtUtc).ThenByDescending(c => c.Id)
            .ToListAsync(cancellationToken).ConfigureAwait(false);

    public void Add(ConsentRecord record) => db.ConsentRecords.Add(record);
}

internal sealed class GlucoseReadingRepository(GlucoTrackDbContext db) : IGlucoseReadingRepository
{
    public Task<GlucoseReading?> FindAsync(Guid userId, Guid id, CancellationToken cancellationToken) =>
        db.GlucoseReadings.FirstOrDefaultAsync(r => r.UserId == userId && r.Id == id, cancellationToken);

    public async Task<(IReadOnlyList<GlucoseReading> Items, int TotalCount)> ListAsync(Guid userId, GlucoseReadingFilter filter, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(filter);
        var query = db.GlucoseReadings.AsNoTracking().Where(r => r.UserId == userId);
        if (filter.FromUtc is { } from)
        {
            query = query.Where(r => r.MeasuredAtUtc >= from);
        }

        if (filter.ToUtc is { } to)
        {
            query = query.Where(r => r.MeasuredAtUtc < to);
        }

        if (filter.Context is { } context)
        {
            query = query.Where(r => r.Context == context);
        }

        if (filter.Source is { } source)
        {
            query = query.Where(r => r.Source == source);
        }

        var total = await query.CountAsync(cancellationToken).ConfigureAwait(false);
        var items = await query
            .OrderByDescending(r => r.MeasuredAtUtc).ThenByDescending(r => r.Id)
            .Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize)
            .ToListAsync(cancellationToken).ConfigureAwait(false);
        return (items, total);
    }

    public async Task<IReadOnlyList<GlucoseValueAt>> ListValuesInPeriodAsync(Guid userId, DateTimeOffset fromUtc, DateTimeOffset toUtc, CancellationToken cancellationToken) =>
        await db.GlucoseReadings.AsNoTracking()
            .Where(r => r.UserId == userId && r.MeasuredAtUtc >= fromUtc && r.MeasuredAtUtc < toUtc)
            .OrderBy(r => r.MeasuredAtUtc)
            .Select(r => new GlucoseValueAt(r.MeasuredAtUtc, r.ValueMgPerDl))
            .ToListAsync(cancellationToken).ConfigureAwait(false);

    public async Task<GlucoseAggregate> AggregateInPeriodAsync(Guid userId, DateTimeOffset fromUtc, DateTimeOffset toUtc, decimal targetLowMgPerDl, decimal targetHighMgPerDl, CancellationToken cancellationToken)
    {
        // One row from the database instead of every reading of the period (up to 90 days of CGM data).
        var aggregate = await db.GlucoseReadings.AsNoTracking()
            .Where(r => r.UserId == userId && r.MeasuredAtUtc >= fromUtc && r.MeasuredAtUtc < toUtc)
            .GroupBy(r => 1)
            .Select(g => new GlucoseAggregate(
                g.Count(),
                g.Sum(r => r.ValueMgPerDl),
                g.Sum(r => r.ValueMgPerDl * r.ValueMgPerDl),
                g.Min(r => r.ValueMgPerDl),
                g.Max(r => r.ValueMgPerDl),
                g.Count(r => r.ValueMgPerDl < targetLowMgPerDl),
                g.Count(r => r.ValueMgPerDl > targetHighMgPerDl)))
            .FirstOrDefaultAsync(cancellationToken).ConfigureAwait(false);
        return aggregate ?? GlucoseAggregate.Empty;
    }

    public Task<GlucoseReading?> FindLatestAsync(Guid userId, CancellationToken cancellationToken) =>
        db.GlucoseReadings.AsNoTracking()
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.MeasuredAtUtc).ThenByDescending(r => r.Id)
            .FirstOrDefaultAsync(cancellationToken);

    public void Add(GlucoseReading reading) => db.GlucoseReadings.Add(reading);

    public void Remove(GlucoseReading reading) => db.GlucoseReadings.Remove(reading);
}

internal sealed class MealRepository(GlucoTrackDbContext db) : IMealRepository
{
    public Task<Meal?> FindAsync(Guid userId, Guid id, CancellationToken cancellationToken) =>
        db.Meals.FirstOrDefaultAsync(m => m.UserId == userId && m.Id == id, cancellationToken);

    public async Task<(IReadOnlyList<Meal> Items, int TotalCount)> ListAsync(Guid userId, MealFilter filter, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(filter);
        var query = db.Meals.AsNoTracking().Where(m => m.UserId == userId);
        if (filter.FromUtc is { } from)
        {
            query = query.Where(m => m.EatenAtUtc >= from);
        }

        if (filter.ToUtc is { } to)
        {
            query = query.Where(m => m.EatenAtUtc < to);
        }

        var total = await query.CountAsync(cancellationToken).ConfigureAwait(false);
        var items = await query
            .OrderByDescending(m => m.EatenAtUtc).ThenByDescending(m => m.Id)
            .Skip((filter.Page - 1) * filter.PageSize).Take(filter.PageSize)
            .ToListAsync(cancellationToken).ConfigureAwait(false);
        return (items, total);
    }

    public async Task<IReadOnlyList<Meal>> ListInPeriodAsync(Guid userId, DateTimeOffset fromUtc, DateTimeOffset toUtc, CancellationToken cancellationToken) =>
        await db.Meals.AsNoTracking()
            .Where(m => m.UserId == userId && m.EatenAtUtc >= fromUtc && m.EatenAtUtc < toUtc)
            .OrderBy(m => m.EatenAtUtc)
            .ToListAsync(cancellationToken).ConfigureAwait(false);

    public void Add(Meal meal) => db.Meals.Add(meal);

    public void Remove(Meal meal) => db.Meals.Remove(meal);
}
