using GlucoTrack.Application.Identity;
using Microsoft.AspNetCore.Identity;

namespace GlucoTrack.Infrastructure.Identity;

/// <summary>
/// An account can sign in once its email is confirmed and, for a child below the consent age, a
/// parent or guardian has approved it. The age is evaluated at each sign-in, so the requirement ends
/// when the user reaches the consent age.
/// </summary>
public sealed class GuardianAwareUserConfirmation(RegistrationOptions options, TimeProvider time) : IUserConfirmation<ApplicationUser>
{
    public async Task<bool> IsConfirmedAsync(UserManager<ApplicationUser> manager, ApplicationUser user)
    {
        ArgumentNullException.ThrowIfNull(manager);
        ArgumentNullException.ThrowIfNull(user);
        return await manager.IsEmailConfirmedAsync(user).ConfigureAwait(false) && !NeedsGuardianConsent(user);
    }

    public bool NeedsGuardianConsent(ApplicationUser user)
    {
        ArgumentNullException.ThrowIfNull(user);
        return user.DateOfBirth is { } birth
            && user.GuardianConsentedAtUtc is null
            && AccountProfileRules.AgeOn(birth, DateOnly.FromDateTime(time.GetUtcNow().UtcDateTime)) < options.GuardianConsentBelowAge;
    }
}
