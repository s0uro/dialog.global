using System.Text.RegularExpressions;
using FluentValidation;

namespace GlucoTrack.Application.Identity;

/// <summary>Validation rules shared by registration and profile updates.</summary>
public static partial class AccountProfileRules
{
    public const int MaximumNameLength = 100;
    public const int MaximumAgeYears = 120;

    /// <summary>Handles that could be mistaken for staff or system accounts.</summary>
    private static readonly HashSet<string> ReservedUsernames = new(StringComparer.OrdinalIgnoreCase)
    {
        "admin", "administrator", "root", "system", "support", "help", "dialog", "glucotrack",
        "security", "staff", "moderator", "official", "info", "contact", "noreply", "no-reply",
        "api", "www", "mail", "doctor", "nurse", "null", "undefined", "me", "user", "users",
    };

    /// <summary>3–30 characters: letters a–z, digits, dot, underscore; starts and ends with a letter or digit.</summary>
    [GeneratedRegex(@"^[a-z0-9](?:[a-z0-9._]{1,28})[a-z0-9]$", RegexOptions.CultureInvariant | RegexOptions.IgnoreCase, matchTimeoutMilliseconds: 100)]
    private static partial Regex UsernamePattern();

    /// <summary>Letters (any script, incl. Greek), combining marks, spaces, apostrophes, dots and hyphens.</summary>
    [GeneratedRegex(@"^\p{L}[\p{L}\p{M}' .\-]*$", RegexOptions.CultureInvariant, matchTimeoutMilliseconds: 100)]
    private static partial Regex NamePattern();

    /// <summary>International format (E.164): + and 8–15 digits.</summary>
    [GeneratedRegex(@"^\+[1-9][0-9]{7,14}$", RegexOptions.CultureInvariant, matchTimeoutMilliseconds: 100)]
    private static partial Regex PhonePattern();

    public static bool IsValidUsername(string? value) =>
        value is not null && UsernamePattern().IsMatch(value) && !value.Contains("..", StringComparison.Ordinal)
        && !ReservedUsernames.Contains(value);

    /// <summary>Removes spaces, dashes and brackets people type in phone numbers.</summary>
    public static string? NormalizePhone(string? value) =>
        string.IsNullOrWhiteSpace(value)
            ? null
            : new string([.. value.Where(c => !char.IsWhiteSpace(c) && c is not '-' and not '(' and not ')' and not '.')]);

    public static string NormalizeUsername(string value) => value.Trim().ToLowerInvariant();

    public static int AgeOn(DateOnly birthDate, DateOnly today)
    {
        var age = today.Year - birthDate.Year;
        return birthDate > today.AddYears(-age) ? age - 1 : age;
    }

    public static IRuleBuilderOptions<T, string?> Username<T>(this IRuleBuilder<T, string?> rule) =>
        rule.Must(v => v is null || IsValidUsername(v.Trim()))
            .WithMessage("Use 3–30 letters, digits, dots or underscores, starting and ending with a letter or digit.");

    public static IRuleBuilderOptions<T, string?> PersonName<T>(this IRuleBuilder<T, string?> rule) =>
        rule.MaximumLength(MaximumNameLength)
            .Must(v => v is null || NamePattern().IsMatch(v.Trim()))
            .WithMessage("Use letters, spaces, apostrophes, dots or hyphens.");

    public static IRuleBuilderOptions<T, string?> PhoneNumber<T>(this IRuleBuilder<T, string?> rule) =>
        rule.MaximumLength(32)
            .Must(v => NormalizePhone(v) is not { } phone || PhonePattern().IsMatch(phone))
            .WithMessage("Enter the number in international format, e.g. +30 69x xxx xxxx.");
}
