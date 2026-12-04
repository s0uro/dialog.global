namespace GlucoTrack.Application.Auditing;

/// <summary>Stable names for audited events.</summary>
public static class AuditActions
{
    public const string UserRegistered = "user.registered";
    public const string EmailConfirmed = "user.email_confirmed";
    public const string LoginSucceeded = "user.login_succeeded";
    public const string LoginFailed = "user.login_failed";
    public const string LockedOut = "user.locked_out";
    public const string Logout = "user.logout";
    public const string LogoutEverywhere = "user.logout_everywhere";
    public const string PasswordChanged = "user.password_changed";
    public const string PasswordReset = "user.password_reset";
    public const string MfaEnabled = "user.mfa_enabled";
    public const string MfaDisabled = "user.mfa_disabled";
    public const string RecoveryCodesRegenerated = "user.recovery_codes_regenerated";
    public const string AccountDeleted = "user.account_deleted";
    public const string GuardianApproved = "user.guardian_approved";
    public const string ProfileUpdated = "user.profile_updated";
    public const string ConsentGranted = "consent.granted";
    public const string ConsentWithdrawn = "consent.withdrawn";
}
