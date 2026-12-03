namespace GlucoTrack.Domain.Glucose;

/// <summary>
/// Where a measurement came from. Preserved on every reading so that reports and analytics can
/// distinguish manual spot checks from imported or continuous (CGM) data.
/// </summary>
public enum MeasurementSource
{
    /// <summary>Entered by hand by the user (for example from a finger-stick meter).</summary>
    Manual = 1,

    /// <summary>Imported from a file or another application.</summary>
    Imported = 2,

    /// <summary>Received from a continuous glucose monitor integration.</summary>
    Cgm = 3,
}
