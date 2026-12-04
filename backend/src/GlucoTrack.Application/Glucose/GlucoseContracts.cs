using FluentValidation;
using GlucoTrack.Application.Common;
using GlucoTrack.Domain.Glucose;

namespace GlucoTrack.Application.Glucose;

/// <summary>Where a value lies relative to the user's personal target range.</summary>
public enum RangeStatus
{
    Below = 1,
    InRange = 2,
    Above = 3,
}

/// <summary>
/// A reading as recorded (<see cref="Value"/>, <see cref="Unit"/>) and converted to the user's
/// display unit (<see cref="DisplayValue"/>, <see cref="DisplayUnit"/>).
/// </summary>
public sealed record GlucoseReadingResponse(
    Guid Id,
    decimal Value,
    GlucoseUnit Unit,
    decimal DisplayValue,
    GlucoseUnit DisplayUnit,
    RangeStatus RangeStatus,
    DateTimeOffset MeasuredAtUtc,
    MeasurementSource Source,
    MeasurementContext Context,
    string? Note,
    DateTimeOffset CreatedAtUtc,
    DateTimeOffset? UpdatedAtUtc);

/// <summary>A manual reading. Readings from devices arrive through integrations, not this request.</summary>
public sealed record SaveGlucoseReadingRequest(
    decimal Value,
    GlucoseUnit Unit,
    DateTimeOffset MeasuredAt,
    MeasurementContext Context,
    string? Note);

public sealed record GlucoseReadingListRequest(
    DateTimeOffset? From,
    DateTimeOffset? To,
    MeasurementContext? Context,
    MeasurementSource? Source,
    int Page = 1,
    int PageSize = Paging.DefaultPageSize);

/// <summary>Period for statistics or daily summaries; defaults to the last 14 days.</summary>
public sealed record GlucosePeriodRequest(DateTimeOffset? From, DateTimeOffset? To);

/// <summary>
/// Descriptive statistics of the readings in a period, in the user's display unit. Percentages
/// are shares of readings (not of time). Values are null when there are fewer than
/// <see cref="MinimumReadings"/> readings, because a few readings do not describe a period.
/// </summary>
public sealed record GlucoseStatisticsResponse(
    DateTimeOffset FromUtc,
    DateTimeOffset ToUtc,
    GlucoseUnit Unit,
    decimal TargetLow,
    decimal TargetHigh,
    int ReadingCount,
    int MinimumReadings,
    bool SufficientData,
    decimal? Average,
    decimal? Minimum,
    decimal? Maximum,
    decimal? StandardDeviation,
    decimal? PercentBelowRange,
    decimal? PercentInRange,
    decimal? PercentAboveRange);

public sealed record DailyGlucoseSummary(DateOnly Date, int ReadingCount, decimal Average, decimal Minimum, decimal Maximum, int InRangeCount);

public sealed record DailyGlucoseSummaryResponse(GlucoseUnit Unit, string TimeZone, IReadOnlyList<DailyGlucoseSummary> Days);

public sealed class SaveGlucoseReadingRequestValidator : AbstractValidator<SaveGlucoseReadingRequest>
{
    public SaveGlucoseReadingRequestValidator()
    {
        RuleFor(r => r.Unit).IsInEnum();
        RuleFor(r => r.Value).GreaterThan(0).PrecisionScale(7, 2, ignoreTrailingZeros: true);
        RuleFor(r => r.MeasuredAt).NotEmpty();
        RuleFor(r => r.Context).IsInEnum();
        RuleFor(r => r.Note).MaximumLength(GlucoseReading.MaximumNoteLength);
    }
}

public sealed class GlucoseReadingListRequestValidator : AbstractValidator<GlucoseReadingListRequest>
{
    public GlucoseReadingListRequestValidator()
    {
        RuleFor(r => r.Context).IsInEnum();
        RuleFor(r => r.Source).IsInEnum();
        RuleFor(r => r.To).GreaterThan(r => r.From).When(r => r.From.HasValue && r.To.HasValue);
        this.PageRules(r => r.Page, r => r.PageSize);
    }
}

public sealed class GlucosePeriodRequestValidator : AbstractValidator<GlucosePeriodRequest>
{
    public GlucosePeriodRequestValidator()
    {
        // Bounds keep the period arithmetic (e.g. to - 14 days) away from DateTimeOffset.MinValue.
        RuleFor(r => r.From).InclusiveBetween(UserTime.EarliestInstant, UserTime.LatestInstant);
        RuleFor(r => r.To).InclusiveBetween(UserTime.EarliestInstant, UserTime.LatestInstant);
        RuleFor(r => r.To).GreaterThan(r => r.From).When(r => r.From.HasValue && r.To.HasValue);
        RuleFor(r => r)
            .Must(r => r.From is null || r.To is null || r.To.Value - r.From.Value <= GlucoseService.MaximumPeriod)
            .WithMessage("The period can be at most 90 days.")
            .OverridePropertyName("to");
    }
}
