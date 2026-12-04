using FluentValidation;

namespace GlucoTrack.Application.Identity;

public sealed record RegisterRequest(
    string Email,
    string Password,
    string? DisplayName,
    string PreferredLanguage,
    string? Username = null,
    string? FirstName = null,
    string? LastName = null,
    string? PhoneNumber = null,
    DateOnly? DateOfBirth = null,
    string? GuardianEmail = null);

/// <summary>PUT /users/me/profile. Date of birth and guardian are fixed at registration.</summary>
public sealed record UpdateProfileRequest(
    string? Username,
    string? FirstName,
    string? LastName,
    string? PhoneNumber,
    string? DisplayName,
    string PreferredLanguage);

public sealed record GuardianConsentRequest(Guid UserId, string Code);

/// <summary><c>Email</c> accepts the email address or the username.</summary>
public sealed record LoginRequest(string Email, string Password, bool RememberMe, string? TwoFactorCode, string? RecoveryCode);

public sealed record RefreshRequest(string RefreshToken);

public sealed record EmailRequest(string Email);

public sealed record ConfirmEmailRequest(Guid UserId, string Code);

public sealed record ResetPasswordRequest(string Email, string Code, string NewPassword);

public sealed record ChangePasswordRequest(string CurrentPassword, string NewPassword);

public sealed record PasswordConfirmationRequest(string Password);

public sealed record EnableMfaRequest(string Code);

internal static class IdentityRules
{
    public const int MinimumPasswordLength = 10;
    public const int MaximumPasswordLength = 128;
    public static readonly string[] Languages = ["en", "el"];

    public static IRuleBuilderOptions<T, string> ValidEmail<T>(this IRuleBuilder<T, string> rule) =>
        rule.NotEmpty().MaximumLength(254).EmailAddress();

    public static IRuleBuilderOptions<T, string> NewPassword<T>(this IRuleBuilder<T, string> rule) =>
        rule.NotEmpty().MinimumLength(MinimumPasswordLength).MaximumLength(MaximumPasswordLength);
}

public sealed class RegisterRequestValidator : AbstractValidator<RegisterRequest>
{
    public RegisterRequestValidator(RegistrationOptions options, TimeProvider time)
    {
        var rules = options;
        RuleFor(r => r.Email).ValidEmail();
        RuleFor(r => r.Password).NewPassword();
        RuleFor(r => r.DisplayName).MaximumLength(100);
        RuleFor(r => r.PreferredLanguage).Must(l => IdentityRules.Languages.Contains(l))
            .WithMessage("Preferred language must be 'en' or 'el'.");
        RuleFor(r => r.Username).Username();
        RuleFor(r => r.FirstName).PersonName();
        RuleFor(r => r.LastName).PersonName();
        RuleFor(r => r.PhoneNumber).PhoneNumber();

        if (rules.RequireProfile)
        {
            RuleFor(r => r.Username).NotEmpty();
            RuleFor(r => r.FirstName).NotEmpty();
            RuleFor(r => r.LastName).NotEmpty();
            RuleFor(r => r.DateOfBirth).NotNull();
        }

        RuleFor(r => r.DateOfBirth)
            .Must(d => d is not { } date || date <= Today(time))
            .WithMessage("The date of birth cannot be in the future.")
            .Must(d => d is not { } date || AccountProfileRules.AgeOn(date, Today(time)) <= AccountProfileRules.MaximumAgeYears)
            .WithMessage("Please check the date of birth.");

        // A parent or guardian approves accounts of children below the digital consent age.
        When(r => r.DateOfBirth is { } date && AccountProfileRules.AgeOn(date, Today(time)) < rules.GuardianConsentBelowAge, () =>
        {
            RuleFor(r => r.GuardianEmail).NotEmpty()
                .WithMessage($"A parent or guardian's email address is required for users under {rules.GuardianConsentBelowAge}.")
                .WithErrorCode("guardian_required");
            RuleFor(r => r.GuardianEmail!).ValidEmail()
                .Must((r, guardian) => !string.Equals(guardian.Trim(), r.Email.Trim(), StringComparison.OrdinalIgnoreCase))
                .WithMessage("The parent or guardian needs their own email address.")
                .When(r => !string.IsNullOrWhiteSpace(r.GuardianEmail));
        });
        RuleFor(r => r.GuardianEmail).MaximumLength(254);
    }

    private static DateOnly Today(TimeProvider time) => DateOnly.FromDateTime(time.GetUtcNow().UtcDateTime);
}

public sealed class UpdateProfileRequestValidator : AbstractValidator<UpdateProfileRequest>
{
    public UpdateProfileRequestValidator(RegistrationOptions options)
    {
        RuleFor(r => r.Username).Username();
        RuleFor(r => r.FirstName).PersonName();
        RuleFor(r => r.LastName).PersonName();
        RuleFor(r => r.PhoneNumber).PhoneNumber();
        RuleFor(r => r.DisplayName).MaximumLength(100);
        RuleFor(r => r.PreferredLanguage).Must(l => IdentityRules.Languages.Contains(l))
            .WithMessage("Preferred language must be 'en' or 'el'.");
        if (options.RequireProfile)
        {
            RuleFor(r => r.Username).NotEmpty();
            RuleFor(r => r.FirstName).NotEmpty();
            RuleFor(r => r.LastName).NotEmpty();
        }
    }
}

public sealed class GuardianConsentRequestValidator : AbstractValidator<GuardianConsentRequest>
{
    public GuardianConsentRequestValidator()
    {
        RuleFor(r => r.UserId).NotEmpty();
        RuleFor(r => r.Code).NotEmpty().MaximumLength(2048);
    }
}

public sealed class LoginRequestValidator : AbstractValidator<LoginRequest>
{
    public LoginRequestValidator()
    {
        RuleFor(r => r.Email).NotEmpty().MaximumLength(254);
        RuleFor(r => r.Password).NotEmpty().MaximumLength(IdentityRules.MaximumPasswordLength);
        RuleFor(r => r.TwoFactorCode).MaximumLength(16);
        RuleFor(r => r.RecoveryCode).MaximumLength(32);
    }
}

public sealed class RefreshRequestValidator : AbstractValidator<RefreshRequest>
{
    public RefreshRequestValidator() => RuleFor(r => r.RefreshToken).NotEmpty().MaximumLength(4096);
}

public sealed class EmailRequestValidator : AbstractValidator<EmailRequest>
{
    public EmailRequestValidator() => RuleFor(r => r.Email).ValidEmail();
}

public sealed class ConfirmEmailRequestValidator : AbstractValidator<ConfirmEmailRequest>
{
    public ConfirmEmailRequestValidator()
    {
        RuleFor(r => r.UserId).NotEmpty();
        RuleFor(r => r.Code).NotEmpty().MaximumLength(2048);
    }
}

public sealed class ResetPasswordRequestValidator : AbstractValidator<ResetPasswordRequest>
{
    public ResetPasswordRequestValidator()
    {
        RuleFor(r => r.Email).ValidEmail();
        RuleFor(r => r.Code).NotEmpty().MaximumLength(2048);
        RuleFor(r => r.NewPassword).NewPassword();
    }
}

public sealed class ChangePasswordRequestValidator : AbstractValidator<ChangePasswordRequest>
{
    public ChangePasswordRequestValidator()
    {
        RuleFor(r => r.CurrentPassword).NotEmpty().MaximumLength(IdentityRules.MaximumPasswordLength);
        RuleFor(r => r.NewPassword).NewPassword().NotEqual(r => r.CurrentPassword)
            .WithMessage("The new password must be different from the current password.");
    }
}

public sealed class PasswordConfirmationRequestValidator : AbstractValidator<PasswordConfirmationRequest>
{
    public PasswordConfirmationRequestValidator() =>
        RuleFor(r => r.Password).NotEmpty().MaximumLength(IdentityRules.MaximumPasswordLength);
}

public sealed class EnableMfaRequestValidator : AbstractValidator<EnableMfaRequest>
{
    public EnableMfaRequestValidator() =>
        RuleFor(r => r.Code).NotEmpty().Matches(@"^[0-9 \-]{6,9}$").WithMessage("Enter the 6-digit code from your authenticator app.");
}
