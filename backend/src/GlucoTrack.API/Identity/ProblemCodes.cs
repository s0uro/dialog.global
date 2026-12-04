namespace GlucoTrack.API.Identity;

/// <summary>Stable error codes returned in problem details (clients translate them).</summary>
public static class ProblemCodes
{
    public const string InvalidCredentials = "auth.invalid_credentials";
    public const string TwoFactorRequired = "auth.two_factor_required";
    public const string InvalidTwoFactorCode = "auth.invalid_two_factor_code";
    public const string LockedOut = "auth.locked_out";
    public const string EmailNotConfirmed = "auth.email_not_confirmed";
    public const string InvalidToken = "auth.invalid_token";
    public const string InvalidRefreshToken = "auth.invalid_refresh_token";
    public const string InvalidPassword = "auth.invalid_password";
    public const string MfaAlreadyEnabled = "auth.mfa_already_enabled";
    public const string MfaNotEnabled = "auth.mfa_not_enabled";
    public const string GuardianConsentRequired = "auth.guardian_consent_required";
    public const string UsernameTaken = "auth.username_taken";
}
