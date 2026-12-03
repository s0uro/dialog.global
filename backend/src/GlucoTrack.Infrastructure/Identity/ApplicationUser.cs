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
}
