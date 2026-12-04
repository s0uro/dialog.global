namespace GlucoTrack.Domain.Glucose;

/// <summary>When a reading was taken, as chosen by the user. Helps explain patterns.</summary>
public enum MeasurementContext
{
    Unspecified = 0,
    Fasting = 1,
    BeforeMeal = 2,
    AfterMeal = 3,
    Bedtime = 4,
    Night = 5,
    Exercise = 6,
    Other = 7,
}
