namespace GlucoTrack.Application.Identity;

/// <summary>Registration rules (configuration section <c>Registration</c>).</summary>
public sealed class RegistrationOptions
{
    public const string SectionName = "Registration";

    /// <summary>
    /// When true, username, first name, last name and date of birth are required at registration.
    /// Off until the web registration form collects them, so the live form keeps working.
    /// </summary>
    public bool RequireProfile { get; set; }

    /// <summary>
    /// Below this age a parent or guardian must approve the account before it can be used
    /// (GDPR Art. 8 lets member states set 13–16; Greece uses 15).
    /// </summary>
    public int GuardianConsentBelowAge { get; set; } = 15;
}
