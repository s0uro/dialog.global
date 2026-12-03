namespace GlucoTrack.Domain.Profiles;

/// <summary>
/// The diabetes type a user reports. Used to adapt onboarding and tracking; it is self-reported
/// information, not a diagnosis made by the application.
/// </summary>
public enum DiabetesType
{
    Type1 = 1,
    Type2 = 2,
    Gestational = 3,
    Other = 4,
    PreferNotToSay = 5,
}
