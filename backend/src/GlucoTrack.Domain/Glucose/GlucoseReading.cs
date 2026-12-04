using GlucoTrack.Domain.Common;

namespace GlucoTrack.Domain.Glucose;

/// <summary>
/// One glucose measurement. The value is kept exactly as recorded (value and unit); a mg/dL
/// copy is stored alongside for range queries and statistics.
/// </summary>
public sealed class GlucoseReading : Entity, IUserOwned, IAuditable
{
    public const int MaximumNoteLength = 500;

    /// <summary>Clock skew tolerated for readings dated slightly in the future.</summary>
    public static readonly TimeSpan FutureTolerance = TimeSpan.FromMinutes(5);

    private GlucoseReading(Guid userId, DateTimeOffset nowUtc)
    {
        UserId = userId;
        CreatedAtUtc = nowUtc;
    }

    // EF Core
    private GlucoseReading()
    {
    }

    public Guid UserId { get; private set; }

    /// <summary>The value as recorded, in <see cref="Unit"/>.</summary>
    public decimal Value { get; private set; }

    public GlucoseUnit Unit { get; private set; }

    /// <summary>The recorded value converted to mg/dL (full precision), for queries and analytics.</summary>
    public decimal ValueMgPerDl { get; private set; }

    /// <summary>When the measurement was taken (UTC).</summary>
    public DateTimeOffset MeasuredAtUtc { get; private set; }

    public MeasurementSource Source { get; private set; }

    public MeasurementContext Context { get; private set; }

    public string? Note { get; private set; }

    public DateTimeOffset CreatedAtUtc { get; private set; }

    public DateTimeOffset? UpdatedAtUtc { get; private set; }

    public GlucoseConcentration Concentration => GlucoseConcentration.Create(Value, Unit);

    /// <exception cref="DomainException">The value, time, source, context or note is invalid.</exception>
    public static GlucoseReading Record(
        Guid userId,
        GlucoseConcentration concentration,
        DateTimeOffset measuredAt,
        MeasurementSource source,
        MeasurementContext context,
        string? note,
        DateTimeOffset nowUtc)
    {
        if (userId == Guid.Empty)
        {
            throw new ArgumentException("A user identifier is required.", nameof(userId));
        }

        var reading = new GlucoseReading(userId, nowUtc);
        reading.Apply(concentration, measuredAt, source, context, note, nowUtc);
        return reading;
    }

    /// <exception cref="DomainException">The value, time, source, context or note is invalid.</exception>
    public void Correct(
        GlucoseConcentration concentration,
        DateTimeOffset measuredAt,
        MeasurementContext context,
        string? note,
        DateTimeOffset nowUtc)
    {
        // The source of a reading is a fact about where it came from and is not editable.
        Apply(concentration, measuredAt, Source, context, note, nowUtc);
        UpdatedAtUtc = nowUtc;
    }

    private void Apply(
        GlucoseConcentration concentration,
        DateTimeOffset measuredAt,
        MeasurementSource source,
        MeasurementContext context,
        string? note,
        DateTimeOffset nowUtc)
    {
        ArgumentNullException.ThrowIfNull(concentration);
        if (measuredAt > nowUtc + FutureTolerance)
        {
            throw new DomainException("glucose.measured_in_future", "A reading cannot be dated in the future.");
        }

        if (!Enum.IsDefined(source))
        {
            throw new DomainException("glucose.source_invalid", "The measurement source is not supported.");
        }

        if (!Enum.IsDefined(context))
        {
            throw new DomainException("glucose.context_invalid", "The measurement context is not supported.");
        }

        var trimmed = string.IsNullOrWhiteSpace(note) ? null : note.Trim();
        if (trimmed is { Length: > MaximumNoteLength })
        {
            throw new DomainException("glucose.note_too_long", "The note is too long.");
        }

        Value = concentration.Value;
        Unit = concentration.Unit;
        ValueMgPerDl = concentration.ToMgPerDl();
        MeasuredAtUtc = measuredAt.ToUniversalTime();
        Source = source;
        Context = context;
        Note = trimmed;
    }
}
