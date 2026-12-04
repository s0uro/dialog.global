using GlucoTrack.Domain.Common;
using GlucoTrack.Domain.Glucose;

namespace GlucoTrack.Domain.Profiles;

/// <summary>
/// A user's self-reported diabetes information and tracking preferences (one per user).
/// </summary>
/// <remarks>
/// Everything here is self-reported and used only to adapt tracking and displays. The
/// application never derives a diagnosis or a treatment from it. Data is kept minimal: a birth
/// year rather than a date of birth, and therapy as yes/no flags without doses.
/// </remarks>
public sealed class HealthProfile : Entity, IUserOwned, IAuditable
{
    /// <summary>Default target range (consensus range for time in range, 70–180 mg/dL).</summary>
    public const decimal DefaultTargetLowMgPerDl = 70m;

    public const decimal DefaultTargetHighMgPerDl = 180m;

    /// <summary>Bounds for a personal target range, agreed with the user's care team.</summary>
    public const decimal MinimumTargetLowMgPerDl = 54m;

    public const decimal MaximumTargetHighMgPerDl = 300m;

    public const decimal MinimumTargetWidthMgPerDl = 20m;

    public const int MaximumTimeZoneLength = 64;

    /// <summary>
    /// Half of the 0.1 mmol/L step in which mmol/L targets are entered, in mg/dL. Targets entered in
    /// mmol/L are checked against the limits with this tolerance, so that the limits as shown in
    /// mmol/L (3.0–16.7) and a range read back in mmol/L can be saved.
    /// </summary>
    private const decimal MmolPerLInputToleranceMgPerDl = 0.05m * GlucoseConcentration.MgPerDlPerMmolPerL;

    private HealthProfile(Guid userId, DateTimeOffset nowUtc)
    {
        UserId = userId;
        CreatedAtUtc = nowUtc;
        GlucoseUnit = GlucoseUnit.MgPerDl;
        TargetLowMgPerDl = DefaultTargetLowMgPerDl;
        TargetHighMgPerDl = DefaultTargetHighMgPerDl;
        TimeZone = "UTC";
    }

    // EF Core
    private HealthProfile()
    {
        TimeZone = "UTC";
    }

    public Guid UserId { get; private set; }

    public DiabetesType? DiabetesType { get; private set; }

    public int? DiagnosisYear { get; private set; }

    public int? BirthYear { get; private set; }

    public bool UsesInsulin { get; private set; }

    public bool UsesGlucoseMonitor { get; private set; }

    /// <summary>Unit in which glucose values are shown to the user (recorded values keep their own unit).</summary>
    public GlucoseUnit GlucoseUnit { get; private set; }

    public decimal TargetLowMgPerDl { get; private set; }

    public decimal TargetHighMgPerDl { get; private set; }

    /// <summary>IANA time zone (e.g. Europe/Athens) used to group readings into the user's days.</summary>
    public string TimeZone { get; private set; }

    public DateTimeOffset CreatedAtUtc { get; private set; }

    public DateTimeOffset? UpdatedAtUtc { get; private set; }

    /// <summary>A profile with defaults: mg/dL, target 70–180 mg/dL, UTC.</summary>
    public static HealthProfile CreateDefault(Guid userId, DateTimeOffset nowUtc)
    {
        if (userId == Guid.Empty)
        {
            throw new ArgumentException("A user identifier is required.", nameof(userId));
        }

        return new HealthProfile(userId, nowUtc);
    }

    /// <exception cref="DomainException">A year is implausible.</exception>
    public void UpdateDiabetesDetails(
        DiabetesType? diabetesType,
        int? diagnosisYear,
        int? birthYear,
        bool usesInsulin,
        bool usesGlucoseMonitor,
        DateTimeOffset nowUtc)
    {
        if (diabetesType is { } type && !Enum.IsDefined(type))
        {
            throw new DomainException("profile.diabetes_type_invalid", "The diabetes type is not supported.");
        }

        var year = nowUtc.UtcDateTime.Year;
        if (birthYear is { } born && (born < 1900 || born > year))
        {
            throw new DomainException("profile.birth_year_invalid", "The birth year is not plausible.");
        }

        if (diagnosisYear is { } diagnosed && (diagnosed < 1900 || diagnosed > year || (birthYear is { } b && diagnosed < b)))
        {
            throw new DomainException("profile.diagnosis_year_invalid", "The diagnosis year is not plausible.");
        }

        DiabetesType = diabetesType;
        DiagnosisYear = diagnosisYear;
        BirthYear = birthYear;
        UsesInsulin = usesInsulin;
        UsesGlucoseMonitor = usesGlucoseMonitor;
        UpdatedAtUtc = nowUtc;
    }

    /// <summary>Sets the display unit, personal target range (given in mg/dL) and time zone.</summary>
    /// <exception cref="DomainException">The unit or range is invalid.</exception>
    public void UpdatePreferences(GlucoseUnit unit, decimal targetLowMgPerDl, decimal targetHighMgPerDl, string timeZone, DateTimeOffset nowUtc)
    {
        if (!Enum.IsDefined(unit))
        {
            throw new DomainException("glucose.unit_invalid", "The glucose unit is not supported.");
        }

        var tolerance = unit == GlucoseUnit.MmolPerL ? MmolPerLInputToleranceMgPerDl : 0m;
        if (targetLowMgPerDl < MinimumTargetLowMgPerDl - tolerance || targetHighMgPerDl > MaximumTargetHighMgPerDl + tolerance
            || targetHighMgPerDl - targetLowMgPerDl < MinimumTargetWidthMgPerDl - (2 * tolerance))
        {
            throw new DomainException(
                "profile.target_range_invalid",
                "The target range must lie within 54–300 mg/dL (3.0–16.7 mmol/L) and be at least 20 mg/dL wide.");
        }

        if (string.IsNullOrWhiteSpace(timeZone) || timeZone.Length > MaximumTimeZoneLength)
        {
            throw new DomainException("profile.time_zone_invalid", "The time zone is not valid.");
        }

        GlucoseUnit = unit;
        TargetLowMgPerDl = targetLowMgPerDl;
        TargetHighMgPerDl = targetHighMgPerDl;
        TimeZone = timeZone;
        UpdatedAtUtc = nowUtc;
    }
}
