using Microsoft.AspNetCore.Identity;

namespace GlucoTrack.Infrastructure.Identity;

/// <summary>
/// The account record managed by ASP.NET Core Identity (credentials, lockout, MFA). Health
/// information lives in separate, user-owned tables — never here.
/// </summary>
public sealed class ApplicationUser : IdentityUser<Guid>
{
    public ApplicationUser()
    {
        Id = Guid.CreateVersion7();
        SecurityStamp = Guid.NewGuid().ToString();
    }

    public string? DisplayName { get; set; }

    /// <summary>BCP 47 language for emails and UI: "en" or "el".</summary>
    public string PreferredLanguage { get; set; } = "en";

    public DateTimeOffset CreatedAtUtc { get; set; }

    /// <summary>Public handle chosen by the user (sign-in alternative to the email). Unique, case-insensitive.</summary>
    public string? Username { get; set; }

    /// <summary>Lower-case form of <see cref="Username"/>; unique index.</summary>
    public string? NormalizedUsername { get; set; }

    public string? FirstName { get; set; }

    public string? LastName { get; set; }

    /// <summary>Set at registration; decides whether a guardian must approve the account.</summary>
    public DateOnly? DateOfBirth { get; set; }

    /// <summary>Parent or guardian who approves the account of a child below the consent age.</summary>
    public string? GuardianEmail { get; set; }

    public DateTimeOffset? GuardianConsentedAtUtc { get; set; }
}
