using System.Globalization;
using Microsoft.AspNetCore.Identity;

namespace GlucoTrack.Infrastructure.Identity;

/// <summary>
/// Length is checked by Identity (≥10). This adds the checks NIST SP 800-63B recommends instead of
/// composition rules: reject commonly used or easily guessed passwords, passwords made of one
/// repeated character or a simple sequence, and passwords containing the user's own email,
/// username or name.
/// </summary>
public sealed class StrongPasswordValidator : IPasswordValidator<ApplicationUser>
{
    public const string TooCommonCode = "PasswordTooCommon";
    public const string ContainsPersonalInfoCode = "PasswordContainsPersonalInfo";
    public const string TooSimpleCode = "PasswordTooSimple";

    // Frequently breached passwords and patterns of 10+ characters (lower-case; compared after
    // removing spaces). Short ones are already rejected by the length rule.
    private static readonly HashSet<string> Common = new(StringComparer.Ordinal)
    {
        "1234567890", "0123456789", "0987654321", "1111111111", "1234512345", "123456789a",
        "qwertyuiop", "asdfghjkl1", "1q2w3e4r5t", "1qaz2wsx3edc", "qazwsxedcrfv", "zaq12wsxcde3",
        "password12", "password123", "password1234", "passw0rd123", "p@ssw0rd123", "p@ssword123",
        "iloveyou12", "iloveyou123", "princess12", "sunshine12", "football12", "baseball12",
        "welcome123", "welcome1234", "letmein123", "monkey1234", "dragon1234", "superman12",
        "qwerty1234", "qwerty12345", "abcdefghij", "abc1234567", "abcd123456", "a1b2c3d4e5",
        "changeme12", "changeme123", "trustno1234", "administrator", "admin12345", "admin123456",
        "diabetes123", "diabetes1234", "glucose123", "insulin123", "dialog1234", "dialog12345",
        "glucotrack1", "correcthorse", "correcthorsebatterystaple", "starwars12", "pokemon123",
        "michael123", "jennifer12", "liverpool1", "chelsea1234", "olympiakos", "olympiacos7",
        "panathinaikos", "kalimera12", "kalimera123", "agapi12345", "s'agapo123", "sagapo1234",
    };

    public Task<IdentityResult> ValidateAsync(UserManager<ApplicationUser> manager, ApplicationUser user, string? password)
    {
        ArgumentNullException.ThrowIfNull(user);
        if (string.IsNullOrEmpty(password))
        {
            return Task.FromResult(IdentityResult.Success);
        }

        var compact = new string([.. password.Where(c => !char.IsWhiteSpace(c))]).ToLower(CultureInfo.InvariantCulture);
        var errors = new List<IdentityError>();

        if (Common.Contains(compact) || Common.Contains(TrimTrailingDigits(compact)))
        {
            errors.Add(new IdentityError { Code = TooCommonCode, Description = "This password is too common. Choose something less predictable, e.g. a few unrelated words." });
        }
        else if (compact.Distinct().Count() <= 2 || IsSequence(compact))
        {
            errors.Add(new IdentityError { Code = TooSimpleCode, Description = "This password is too easy to guess." });
        }

        if (PersonalParts(user).Any(part => compact.Contains(part, StringComparison.Ordinal)))
        {
            errors.Add(new IdentityError { Code = ContainsPersonalInfoCode, Description = "The password must not contain your email, username or name." });
        }

        return Task.FromResult(errors.Count == 0 ? IdentityResult.Success : IdentityResult.Failed([.. errors]));
    }

    private static string TrimTrailingDigits(string value) => value.TrimEnd('0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '!', '.');

    private static bool IsSequence(string value)
    {
        if (value.Length < 2)
        {
            return false;
        }

        var step = value[1] - value[0];
        if (Math.Abs(step) != 1)
        {
            return false;
        }

        for (var i = 2; i < value.Length; i++)
        {
            if (value[i] - value[i - 1] != step)
            {
                return false;
            }
        }

        return true;
    }

    private static IEnumerable<string> PersonalParts(ApplicationUser user)
    {
        var candidates = new[] { user.Email?.Split('@')[0], user.Username, user.FirstName, user.LastName };
        return candidates
            .Where(c => !string.IsNullOrWhiteSpace(c))
            .Select(c => new string([.. c!.Where(ch => !char.IsWhiteSpace(ch))]).ToLower(CultureInfo.InvariantCulture))
            .Where(c => c.Length >= 4);
    }
}
