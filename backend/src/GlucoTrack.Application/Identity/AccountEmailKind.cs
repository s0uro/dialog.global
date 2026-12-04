using GlucoTrack.Application.Abstractions;

namespace GlucoTrack.Application.Identity;

public enum AccountEmailKind
{
    ConfirmEmail = 1,
    ResetPassword = 2,
    AlreadyRegistered = 3,
    AccountDeleted = 4,
    Welcome = 5,
    PasswordChanged = 6,
    MfaEnabled = 7,
    MfaDisabled = 8,
    /// <summary>Sent to a parent or guardian to approve a child's account.</summary>
    GuardianConsent = 9,
    /// <summary>Sent to the child when the guardian approved the account.</summary>
    GuardianApproved = 10,
}

/// <summary>Builds localized account emails (English/Greek).</summary>
public interface IAccountEmailComposer
{
    /// <param name="kind">Which email to build.</param>
    /// <param name="recipient">Recipient address.</param>
    /// <param name="language">"en" or "el"; anything else falls back to English.</param>
    /// <param name="link">One-time action link, or null for purely informational emails.</param>
    EmailMessage Compose(AccountEmailKind kind, string recipient, string language, Uri? link);
}
