using GlucoTrack.Domain.Consents;
using GlucoTrack.Domain.Glucose;
using GlucoTrack.Domain.Nutrition;
using GlucoTrack.Domain.Profiles;

namespace GlucoTrack.Application.Abstractions;

// Every method takes the owner's user id, supplied by the use case from ICurrentUser. A record
// that belongs to another user is indistinguishable from one that does not exist.

public interface IHealthProfileRepository
{
    Task<HealthProfile?> FindAsync(Guid userId, CancellationToken cancellationToken);

    void Add(HealthProfile profile);
}

public interface IConsentRepository
{
    /// <summary>All decisions of the user, newest first.</summary>
    Task<IReadOnlyList<ConsentRecord>> ListAsync(Guid userId, CancellationToken cancellationToken);

    void Add(ConsentRecord record);
}

/// <summary>Filters for listing readings; times are UTC, inclusive start and exclusive end.</summary>
public sealed record GlucoseReadingFilter(
    DateTimeOffset? FromUtc,
    DateTimeOffset? ToUtc,
    MeasurementContext? Context,
    MeasurementSource? Source,
    int Page,
    int PageSize);

/// <summary>A reading reduced to what period calculations need.</summary>
public readonly record struct GlucoseValueAt(DateTimeOffset MeasuredAtUtc, decimal ValueMgPerDl);

/// <summary>Sufficient statistics of a set of readings, in mg/dL.</summary>
public sealed record GlucoseAggregate(int Count, decimal Sum, decimal SumOfSquares, decimal Minimum, decimal Maximum, int BelowCount, int AboveCount)
{
    public static readonly GlucoseAggregate Empty = new(0, 0, 0, 0, 0, 0, 0);
}

public interface IGlucoseReadingRepository
{
    Task<GlucoseReading?> FindAsync(Guid userId, Guid id, CancellationToken cancellationToken);

    /// <summary>A page of readings, newest first, and the total number matching the filter.</summary>
    Task<(IReadOnlyList<GlucoseReading> Items, int TotalCount)> ListAsync(Guid userId, GlucoseReadingFilter filter, CancellationToken cancellationToken);

    /// <summary>Time and canonical value of every reading in [fromUtc, toUtc), oldest first.</summary>
    Task<IReadOnlyList<GlucoseValueAt>> ListValuesInPeriodAsync(Guid userId, DateTimeOffset fromUtc, DateTimeOffset toUtc, CancellationToken cancellationToken);

    /// <summary>
    /// Aggregates over the readings in [fromUtc, toUtc), computed by the database so no rows are
    /// transferred. Below/above counts use the given targets in mg/dL (bounds count as in range).
    /// </summary>
    Task<GlucoseAggregate> AggregateInPeriodAsync(Guid userId, DateTimeOffset fromUtc, DateTimeOffset toUtc, decimal targetLowMgPerDl, decimal targetHighMgPerDl, CancellationToken cancellationToken);

    Task<GlucoseReading?> FindLatestAsync(Guid userId, CancellationToken cancellationToken);

    void Add(GlucoseReading reading);

    void Remove(GlucoseReading reading);
}

public sealed record MealFilter(DateTimeOffset? FromUtc, DateTimeOffset? ToUtc, int Page, int PageSize);

public interface IMealRepository
{
    Task<Meal?> FindAsync(Guid userId, Guid id, CancellationToken cancellationToken);

    Task<(IReadOnlyList<Meal> Items, int TotalCount)> ListAsync(Guid userId, MealFilter filter, CancellationToken cancellationToken);

    /// <summary>All meals in [fromUtc, toUtc), oldest first.</summary>
    Task<IReadOnlyList<Meal>> ListInPeriodAsync(Guid userId, DateTimeOffset fromUtc, DateTimeOffset toUtc, CancellationToken cancellationToken);

    void Add(Meal meal);

    void Remove(Meal meal);
}

/// <summary>Commits the changes made through the repositories in one transaction.</summary>
public interface IUnitOfWork
{
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
