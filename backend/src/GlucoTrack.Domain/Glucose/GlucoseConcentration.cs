using GlucoTrack.Domain.Common;

namespace GlucoTrack.Domain.Glucose;

/// <summary>
/// An immutable glucose concentration that remembers the value and unit it was recorded in.
/// </summary>
/// <remarks>
/// <para>
/// The original value and unit are never modified. Conversions return new numbers for display
/// and analytics; they do not replace the recorded measurement.
/// </para>
/// <para>
/// Conversion uses the molar mass of glucose (C6H12O6, 180.156 g/mol): 1 mmol/L = 18.0156 mg/dL.
/// Some devices use 18.0 or 18.016; because the recorded unit is preserved, a value that was
/// recorded in mmol/L is always shown back exactly as recorded when the user's display unit is
/// mmol/L. The same constant is used in packages/validation so web, mobile and backend agree.
/// </para>
/// </remarks>
public sealed record GlucoseConcentration
{
    /// <summary>mg/dL per mmol/L, derived from the molar mass of glucose (180.156 g/mol).</summary>
    public const decimal MgPerDlPerMmolPerL = 18.0156m;

    /// <summary>Lowest value accepted, in mg/dL. Below the reporting range of consumer meters.</summary>
    public const decimal MinimumMgPerDl = 10m;

    /// <summary>Highest value accepted, in mg/dL. Above the reporting range of consumer meters.</summary>
    public const decimal MaximumMgPerDl = 1000m;

    private const int RangeCheckDecimals = 6;

    private GlucoseConcentration(decimal value, GlucoseUnit unit)
    {
        Value = value;
        Unit = unit;
    }

    /// <summary>The value exactly as it was recorded.</summary>
    public decimal Value { get; }

    /// <summary>The unit the value was recorded in.</summary>
    public GlucoseUnit Unit { get; }

    /// <summary>
    /// Creates a concentration after checking that the unit is known and the value lies within
    /// the plausible range (10–1000 mg/dL or the mmol/L equivalent).
    /// </summary>
    /// <exception cref="DomainException">The unit is unknown or the value is outside the plausible range.</exception>
    public static GlucoseConcentration Create(decimal value, GlucoseUnit unit)
    {
        if (!Enum.IsDefined(unit))
        {
            throw new DomainException("glucose.unit_invalid", "The glucose unit is not supported.");
        }

        // The range check uses the mg/dL equivalent rounded to 6 decimals so that a value converted
        // at full precision (e.g. 10 mg/dL -> 0.555...mmol/L -> 9.99999...mg/dL) is not rejected
        // because of decimal division residue. 1e-6 mg/dL is far below clinical significance.
        var mgPerDl = Math.Round(unit == GlucoseUnit.MgPerDl ? value : value * MgPerDlPerMmolPerL, RangeCheckDecimals, MidpointRounding.AwayFromZero);
        if (mgPerDl < MinimumMgPerDl || mgPerDl > MaximumMgPerDl)
        {
            throw new DomainException(
                "glucose.value_out_of_range",
                "The glucose value is outside the plausible range of 10–1000 mg/dL (0.6–55.5 mmol/L).");
        }

        return new GlucoseConcentration(value, unit);
    }

    /// <summary>The concentration in mg/dL at full precision (no rounding).</summary>
    public decimal ToMgPerDl() => Unit == GlucoseUnit.MgPerDl ? Value : Value * MgPerDlPerMmolPerL;

    /// <summary>The concentration in mmol/L at full precision (no rounding).</summary>
    public decimal ToMmolPerL() => Unit == GlucoseUnit.MmolPerL ? Value : Value / MgPerDlPerMmolPerL;

    /// <summary>The concentration in the requested unit at full precision.</summary>
    public decimal In(GlucoseUnit unit) => unit switch
    {
        GlucoseUnit.MgPerDl => ToMgPerDl(),
        GlucoseUnit.MmolPerL => ToMmolPerL(),
        _ => throw new DomainException("glucose.unit_invalid", "The glucose unit is not supported."),
    };

    /// <summary>
    /// The concentration rounded for display: whole numbers for mg/dL, one decimal for mmol/L,
    /// with midpoints rounded away from zero.
    /// </summary>
    public decimal ForDisplay(GlucoseUnit unit) =>
        Math.Round(In(unit), DisplayDecimals(unit), MidpointRounding.AwayFromZero);

    /// <summary>The number of decimals conventionally shown for a unit.</summary>
    public static int DisplayDecimals(GlucoseUnit unit) => unit == GlucoseUnit.MmolPerL ? 1 : 0;
}
