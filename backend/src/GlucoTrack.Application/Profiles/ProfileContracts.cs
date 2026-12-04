using FluentValidation;
using GlucoTrack.Application.Common;
using GlucoTrack.Domain.Glucose;
using GlucoTrack.Domain.Profiles;

namespace GlucoTrack.Application.Profiles;

public sealed record HealthProfileResponse(
    DiabetesType? DiabetesType,
    int? DiagnosisYear,
    int? BirthYear,
    bool UsesInsulin,
    bool UsesGlucoseMonitor,
    DateTimeOffset? UpdatedAtUtc);

public sealed record UpdateHealthProfileRequest(
    DiabetesType? DiabetesType,
    int? DiagnosisYear,
    int? BirthYear,
    bool UsesInsulin,
    bool UsesGlucoseMonitor);

/// <summary>Display preferences. Targets are given in <see cref="GlucoseUnit"/> and also in mg/dL.</summary>
public sealed record PreferencesResponse(
    GlucoseUnit GlucoseUnit,
    decimal TargetLow,
    decimal TargetHigh,
    decimal TargetLowMgPerDl,
    decimal TargetHighMgPerDl,
    string TimeZone,
    DateTimeOffset? UpdatedAtUtc);

/// <summary>Targets are interpreted in the chosen <see cref="GlucoseUnit"/>.</summary>
public sealed record UpdatePreferencesRequest(GlucoseUnit GlucoseUnit, decimal TargetLow, decimal TargetHigh, string TimeZone);

public sealed class UpdateHealthProfileRequestValidator : AbstractValidator<UpdateHealthProfileRequest>
{
    public UpdateHealthProfileRequestValidator()
    {
        RuleFor(r => r.DiabetesType).IsInEnum();
        RuleFor(r => r.BirthYear).InclusiveBetween(1900, 2100);
        RuleFor(r => r.DiagnosisYear).InclusiveBetween(1900, 2100);
    }
}

public sealed class UpdatePreferencesRequestValidator : AbstractValidator<UpdatePreferencesRequest>
{
    public UpdatePreferencesRequestValidator()
    {
        RuleFor(r => r.GlucoseUnit).IsInEnum();
        // Upper bound only guards the unit conversion against overflow; the domain checks the range.
        RuleFor(r => r.TargetLow).GreaterThan(0).LessThanOrEqualTo(GlucoseConcentration.MaximumMgPerDl);
        RuleFor(r => r.TargetHigh).GreaterThan(r => r.TargetLow).LessThanOrEqualTo(GlucoseConcentration.MaximumMgPerDl);
        RuleFor(r => r.TimeZone).NotEmpty().MaximumLength(HealthProfile.MaximumTimeZoneLength)
            .Must(UserTime.IsKnown).WithMessage("Time zone must be an IANA identifier such as Europe/Athens.");
    }
}
