namespace GlucoTrack.Application.Identity;

/// <summary>GET /api/v1/users/me</summary>
public sealed record CurrentUserResponse(
    Guid Id,
    string Email,
    bool EmailConfirmed,
    string? DisplayName,
    string PreferredLanguage,
    bool TwoFactorEnabled,
    DateTimeOffset CreatedAtUtc);

public sealed record MfaStatusResponse(bool Enabled, bool HasAuthenticator, int RecoveryCodesLeft);

public sealed record AuthenticatorSetupResponse(string SharedKey, string AuthenticatorUri);

public sealed record RecoveryCodesResponse(IReadOnlyList<string> RecoveryCodes);
