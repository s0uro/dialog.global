using System.Globalization;
using System.Text.Encodings.Web;
using Asp.Versioning;
using GlucoTrack.API.Identity;
using GlucoTrack.Application.Abstractions;
using GlucoTrack.Application.Auditing;
using GlucoTrack.Application.Identity;
using GlucoTrack.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace GlucoTrack.API.Controllers.V1;

/// <summary>The signed-in user's own account: details, password, multi-factor authentication and deletion.</summary>
[ApiVersion(1)]
[Route("api/v{version:apiVersion}/users/me")]
public sealed class UsersController(
    UserManager<ApplicationUser> users,
    SignInManager<ApplicationUser> signIn,
    AccountEmailDispatcher emails,
    AuthLinks links,
    IAuditLogger audit,
    UrlEncoder urlEncoder) : ApiControllerBase
{
    private const int RecoveryCodeCount = 10;

    /// <summary>Label shown in authenticator apps (display name only, not an identifier).</summary>
    private const string AuthenticatorIssuer = "DIALOG";

    [HttpGet]
    [ProducesResponseType<CurrentUserResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<CurrentUserResponse>> Get()
    {
        var user = await users.GetUserAsync(User);
        if (user is null)
        {
            return Unauthorized();
        }

        return Ok(ToResponse(user));
    }

    /// <summary>
    /// Updates username, names, phone, display name and language. Date of birth and guardian are
    /// set at registration and cannot be changed here.
    /// </summary>
    [HttpPut("profile")]
    [ProducesResponseType<CurrentUserResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<CurrentUserResponse>> UpdateProfile(UpdateProfileRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var user = await users.GetUserAsync(User);
        if (user is null)
        {
            return Unauthorized();
        }

        var username = string.IsNullOrWhiteSpace(request.Username) ? null : request.Username.Trim();
        var normalized = username is null ? null : AccountProfileRules.NormalizeUsername(username);
        if (normalized is not null && normalized != user.NormalizedUsername
            && await users.Users.AnyAsync(u => u.NormalizedUsername == normalized && u.Id != user.Id, cancellationToken))
        {
            return FieldProblem("username", "This username is already taken.", ProblemCodes.UsernameTaken);
        }

        user.Username = username;
        user.NormalizedUsername = normalized;
        user.FirstName = string.IsNullOrWhiteSpace(request.FirstName) ? null : request.FirstName.Trim();
        user.LastName = string.IsNullOrWhiteSpace(request.LastName) ? null : request.LastName.Trim();
        user.PhoneNumber = AccountProfileRules.NormalizePhone(request.PhoneNumber);
        user.DisplayName = string.IsNullOrWhiteSpace(request.DisplayName) ? null : request.DisplayName.Trim();
        user.PreferredLanguage = request.PreferredLanguage;

        try
        {
            var result = await users.UpdateAsync(user);
            if (!result.Succeeded)
            {
                return IdentityValidationProblem(result, nameof(UpdateProfileRequest.Username));
            }
        }
        catch (Microsoft.EntityFrameworkCore.DbUpdateException) when (normalized is not null)
        {
            return FieldProblem("username", "This username is already taken.", ProblemCodes.UsernameTaken);
        }

        await audit.WriteAsync(AuditActions.ProfileUpdated, user.Id, cancellationToken);
        return Ok(ToResponse(user));
    }

    private static CurrentUserResponse ToResponse(ApplicationUser user) => new(
        user.Id, user.Email ?? string.Empty, user.EmailConfirmed, user.DisplayName,
        user.PreferredLanguage, user.TwoFactorEnabled, user.CreatedAtUtc,
        user.Username, user.FirstName, user.LastName, user.PhoneNumber, user.DateOfBirth);

    /// <summary>Changes the password. Other sessions are signed out; this session stays signed in.</summary>
    [HttpPut("password")]
    [EnableRateLimiting(Hosting.ApiServiceCollectionExtensions.PasswordConfirmationRateLimitPolicy)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> ChangePassword(ChangePasswordRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var user = await users.GetUserAsync(User);
        if (user is null)
        {
            return Unauthorized();
        }

        // Verify the current password first so failures count toward lockout.
        if (await ConfirmPasswordAsync(user, request.CurrentPassword) is { } refused)
        {
            return refused;
        }

        var result = await users.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
        if (!result.Succeeded)
        {
            return IdentityValidationProblem(result, nameof(ChangePasswordRequest.NewPassword));
        }

        await RefreshCookieIfUsedAsync(user);
        await audit.WriteAsync(AuditActions.PasswordChanged, user.Id, cancellationToken);
        await emails.TrySendAsync(AccountEmailKind.PasswordChanged, user.Email, user.PreferredLanguage, links.ForgotPassword(), cancellationToken);
        return NoContent();
    }

    [HttpGet("mfa")]
    [ProducesResponseType<MfaStatusResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<MfaStatusResponse>> GetMfa()
    {
        var user = await users.GetUserAsync(User);
        if (user is null)
        {
            return Unauthorized();
        }

        return Ok(new MfaStatusResponse(
            user.TwoFactorEnabled,
            await users.GetAuthenticatorKeyAsync(user) is not null,
            await users.CountRecoveryCodesAsync(user)));
    }

    /// <summary>Starts authenticator-app setup: returns a new shared key and an otpauth:// URI for a QR code.</summary>
    [HttpPost("mfa/authenticator")]
    [ProducesResponseType<AuthenticatorSetupResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AuthenticatorSetupResponse>> SetupAuthenticator()
    {
        var user = await users.GetUserAsync(User);
        if (user is null)
        {
            return Unauthorized();
        }

        if (user.TwoFactorEnabled)
        {
            return ProblemWithCode(StatusCodes.Status409Conflict, "Two-factor authentication is already enabled.", ProblemCodes.MfaAlreadyEnabled);
        }

        await users.ResetAuthenticatorKeyAsync(user);
        var key = await users.GetAuthenticatorKeyAsync(user) ?? throw new InvalidOperationException("Authenticator key was not generated.");
        var uri = string.Format(
            CultureInfo.InvariantCulture,
            "otpauth://totp/{0}:{1}?secret={2}&issuer={0}&digits=6",
            urlEncoder.Encode(AuthenticatorIssuer),
            urlEncoder.Encode(user.Email ?? string.Empty),
            key);
        return Ok(new AuthenticatorSetupResponse(FormatKey(key), uri));
    }

    /// <summary>Verifies the first authenticator code, enables MFA and returns one-time recovery codes.</summary>
    [HttpPost("mfa/enable")]
    [ProducesResponseType<RecoveryCodesResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<RecoveryCodesResponse>> EnableMfa(EnableMfaRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var user = await users.GetUserAsync(User);
        if (user is null)
        {
            return Unauthorized();
        }

        if (user.TwoFactorEnabled)
        {
            return ProblemWithCode(StatusCodes.Status409Conflict, "Two-factor authentication is already enabled.", ProblemCodes.MfaAlreadyEnabled);
        }

        var code = request.Code.Replace(" ", string.Empty, StringComparison.Ordinal).Replace("-", string.Empty, StringComparison.Ordinal);
        var valid = await users.VerifyTwoFactorTokenAsync(user, users.Options.Tokens.AuthenticatorTokenProvider, code);
        if (!valid)
        {
            return ProblemWithCode(StatusCodes.Status400BadRequest, "The verification code is not valid.", ProblemCodes.InvalidTwoFactorCode);
        }

        await users.SetTwoFactorEnabledAsync(user, true);
        var codes = await users.GenerateNewTwoFactorRecoveryCodesAsync(user, RecoveryCodeCount) ?? [];
        await RefreshCookieIfUsedAsync(user);
        await audit.WriteAsync(AuditActions.MfaEnabled, user.Id, cancellationToken);
        await emails.TrySendAsync(AccountEmailKind.MfaEnabled, user.Email, user.PreferredLanguage, null, cancellationToken);
        return Ok(new RecoveryCodesResponse([.. codes]));
    }

    /// <summary>Disables MFA after confirming the password, and removes the authenticator key.</summary>
    [HttpPost("mfa/disable")]
    [EnableRateLimiting(Hosting.ApiServiceCollectionExtensions.PasswordConfirmationRateLimitPolicy)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> DisableMfa(PasswordConfirmationRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var user = await users.GetUserAsync(User);
        if (user is null)
        {
            return Unauthorized();
        }

        if (await ConfirmPasswordAsync(user, request.Password) is { } refused)
        {
            return refused;
        }

        await users.SetTwoFactorEnabledAsync(user, false);
        await users.ResetAuthenticatorKeyAsync(user);
        await RefreshCookieIfUsedAsync(user);
        await audit.WriteAsync(AuditActions.MfaDisabled, user.Id, cancellationToken);
        await emails.TrySendAsync(AccountEmailKind.MfaDisabled, user.Email, user.PreferredLanguage, links.ForgotPassword(), cancellationToken);
        return NoContent();
    }

    /// <summary>Replaces all recovery codes with new ones (old codes stop working).</summary>
    [HttpPost("mfa/recovery-codes")]
    [EnableRateLimiting(Hosting.ApiServiceCollectionExtensions.PasswordConfirmationRateLimitPolicy)]
    [ProducesResponseType<RecoveryCodesResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<RecoveryCodesResponse>> RegenerateRecoveryCodes(PasswordConfirmationRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var user = await users.GetUserAsync(User);
        if (user is null)
        {
            return Unauthorized();
        }

        if (await ConfirmPasswordAsync(user, request.Password) is { } refused)
        {
            return refused;
        }

        if (!user.TwoFactorEnabled)
        {
            return ProblemWithCode(StatusCodes.Status400BadRequest, "Two-factor authentication is not enabled.", ProblemCodes.MfaNotEnabled);
        }

        var codes = await users.GenerateNewTwoFactorRecoveryCodesAsync(user, RecoveryCodeCount) ?? [];
        await audit.WriteAsync(AuditActions.RecoveryCodesRegenerated, user.Id, cancellationToken);
        return Ok(new RecoveryCodesResponse([.. codes]));
    }

    /// <summary>
    /// Permanently deletes the account and all data it owns, after confirming the password.
    /// This cannot be undone.
    /// </summary>
    [HttpDelete]
    [EnableRateLimiting(Hosting.ApiServiceCollectionExtensions.PasswordConfirmationRateLimitPolicy)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> Delete(PasswordConfirmationRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var user = await users.GetUserAsync(User);
        if (user is null)
        {
            return Unauthorized();
        }

        if (await ConfirmPasswordAsync(user, request.Password) is { } refused)
        {
            return refused;
        }

        var (email, language, id) = (user.Email, user.PreferredLanguage, user.Id);
        var result = await users.DeleteAsync(user);
        if (!result.Succeeded)
        {
            throw new InvalidOperationException("The account could not be deleted.");
        }

        await signIn.SignOutAsync();
        await audit.WriteAsync(AuditActions.AccountDeleted, id, cancellationToken);
        // A delivery failure must not turn a completed deletion into an error response.
        await emails.TrySendAsync(AccountEmailKind.AccountDeleted, email, language, null, cancellationToken);

        return NoContent();
    }

    /// <summary>
    /// Re-checks the password for a sensitive action. Wrong passwords count toward the same lockout
    /// as sign-in, so a stolen session cannot be used to guess the password.
    /// </summary>
    private async Task<ObjectResult?> ConfirmPasswordAsync(ApplicationUser user, string password)
    {
        if (await users.IsLockedOutAsync(user))
        {
            return LockedOut();
        }

        if (await users.CheckPasswordAsync(user, password))
        {
            await users.ResetAccessFailedCountAsync(user);
            return null;
        }

        await users.AccessFailedAsync(user);
        return await users.IsLockedOutAsync(user)
            ? LockedOut()
            : ProblemWithCode(StatusCodes.Status400BadRequest, "The password is incorrect.", ProblemCodes.InvalidPassword);
    }

    private ObjectResult LockedOut() =>
        ProblemWithCode(StatusCodes.Status400BadRequest, "Too many incorrect passwords. Try again later.", ProblemCodes.LockedOut);

    private async Task RefreshCookieIfUsedAsync(ApplicationUser user)
    {
        // Security-sensitive changes rotate the security stamp; re-issue the cookie so the
        // current web session continues while other sessions are invalidated.
        if (User.Identity?.AuthenticationType == IdentityConstants.ApplicationScheme)
        {
            await signIn.RefreshSignInAsync(user);
        }
    }

    private static string FormatKey(string key) =>
        string.Join(' ', Enumerable.Range(0, (key.Length + 3) / 4).Select(i => key.Substring(i * 4, Math.Min(4, key.Length - (i * 4)))))
            .ToLowerInvariant();
}
