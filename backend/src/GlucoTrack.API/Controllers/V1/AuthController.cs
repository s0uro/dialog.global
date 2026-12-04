using System.Diagnostics.CodeAnalysis;
using Asp.Versioning;
using GlucoTrack.API.Identity;
using GlucoTrack.Application.Abstractions;
using GlucoTrack.Application.Auditing;
using GlucoTrack.Application.Identity;
using GlucoTrack.Infrastructure.Identity;
using Microsoft.AspNetCore.Authentication.BearerToken;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace GlucoTrack.API.Controllers.V1;

/// <summary>
/// Registration, sign-in (cookie for the web app, bearer tokens for mobile), email confirmation
/// and password recovery. Endpoints that take an email address always answer the same way whether
/// or not an account exists, so they cannot be used to discover registered users.
/// </summary>
[ApiVersion(1)]
[Route("api/v{version:apiVersion}/auth")]
[EnableRateLimiting(Hosting.ApiServiceCollectionExtensions.AuthRateLimitPolicy)]
public sealed partial class AuthController(
    UserManager<ApplicationUser> users,
    SignInManager<ApplicationUser> signIn,
    IOptionsMonitor<BearerTokenOptions> bearerOptions,
    AccountEmailDispatcher emails,
    IAuditLogger audit,
    AuthLinks links,
    GuardianAwareUserConfirmation confirmation,
    TimeProvider time) : ApiControllerBase
{
    /// <summary>Creates an account and sends a confirmation email. Always returns 202.</summary>
    [HttpPost("register")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status202Accepted)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> Register(RegisterRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var email = request.Email.Trim();
        var username = Clean(request.Username);

        // Checked before looking at the email, so the answer never depends on whether the email
        // is registered (usernames are public handles; emails are not).
        if (username is not null && await UsernameTakenAsync(username, null, cancellationToken))
        {
            return UsernameTaken();
        }

        var existing = await users.FindByEmailAsync(email);
        if (existing is not null)
        {
            if (existing.EmailConfirmed)
            {
                await SendAsync(AccountEmailKind.AlreadyRegistered, existing, links.ForgotPassword(), cancellationToken);
            }
            else
            {
                await SendConfirmationAsync(existing, cancellationToken);
            }

            return Accepted();
        }

        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            DisplayName = string.IsNullOrWhiteSpace(request.DisplayName) ? null : request.DisplayName.Trim(),
            PreferredLanguage = request.PreferredLanguage,
            CreatedAtUtc = time.GetUtcNow(),
            Username = username,
            NormalizedUsername = username is null ? null : AccountProfileRules.NormalizeUsername(username),
            FirstName = Clean(request.FirstName),
            LastName = Clean(request.LastName),
            PhoneNumber = AccountProfileRules.NormalizePhone(request.PhoneNumber),
            DateOfBirth = request.DateOfBirth,
        };
        if (confirmation.NeedsGuardianConsent(user))
        {
            user.GuardianEmail = Clean(request.GuardianEmail);
        }

        IdentityResult result;
        try
        {
            result = await users.CreateAsync(user, request.Password);
        }
        catch (DbUpdateException) when (username is not null)
        {
            // Unique index: another registration took the username a moment earlier.
            return UsernameTaken();
        }

        if (!result.Succeeded)
        {
            return IdentityValidationProblem(result, nameof(RegisterRequest.Password));
        }

        await audit.WriteAsync(AuditActions.UserRegistered, user.Id, cancellationToken);
        await SendConfirmationAsync(user, cancellationToken);
        if (user.GuardianEmail is not null)
        {
            await SendGuardianConsentAsync(user, cancellationToken);
        }

        return Accepted();
    }

    /// <summary>Confirms an email address using the code from the confirmation email.</summary>
    [HttpPost("confirm-email")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> ConfirmEmail(ConfirmEmailRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var user = await users.FindByIdAsync(request.UserId.ToString());
        var token = AuthLinks.DecodeToken(request.Code);
        if (user is null || token is null)
        {
            return InvalidToken();
        }

        if (user.EmailConfirmed)
        {
            return NoContent();
        }

        var result = await users.ConfirmEmailAsync(user, token);
        if (!result.Succeeded)
        {
            return InvalidToken();
        }

        await audit.WriteAsync(AuditActions.EmailConfirmed, user.Id, cancellationToken);
        await SendAsync(AccountEmailKind.Welcome, user, links.SignIn(), cancellationToken);
        return NoContent();
    }

    /// <summary>Sends a new confirmation email if an unconfirmed account exists. Always returns 202.</summary>
    [HttpPost("resend-confirmation")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status202Accepted)]
    public async Task<ActionResult> ResendConfirmation(EmailRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var user = await users.FindByEmailAsync(request.Email.Trim());
        if (user is { EmailConfirmed: false })
        {
            await SendConfirmationAsync(user, cancellationToken);
        }

        return Accepted();
    }

    /// <summary>
    /// Signs in. With <c>useCookies=true</c> (web) a secure, HttpOnly session cookie is set; otherwise
    /// (mobile) the body contains <c>accessToken</c>, <c>refreshToken</c> and <c>expiresIn</c>.
    /// When MFA is enabled, send <c>twoFactorCode</c> or <c>recoveryCode</c>.
    /// </summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType<AccessTokenResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult> Login(LoginRequest request, [FromQuery] bool useCookies, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        signIn.AuthenticationScheme = useCookies ? IdentityConstants.ApplicationScheme : IdentityConstants.BearerScheme;
        var persistent = useCookies && request.RememberMe;

        var user = await FindByEmailOrUsernameAsync(request.Email, cancellationToken);
        if (user is null)
        {
            await audit.WriteAsync(AuditActions.LoginFailed, null, cancellationToken);
            return ProblemWithCode(StatusCodes.Status401Unauthorized, "The email or password is incorrect.", ProblemCodes.InvalidCredentials);
        }

        var result = await signIn.PasswordSignInAsync(user, request.Password, persistent, lockoutOnFailure: true);
        if (result.RequiresTwoFactor)
        {
            if (!string.IsNullOrWhiteSpace(request.TwoFactorCode))
            {
                result = await signIn.TwoFactorAuthenticatorSignInAsync(NormalizeCode(request.TwoFactorCode), persistent, rememberClient: false);
            }
            else if (!string.IsNullOrWhiteSpace(request.RecoveryCode))
            {
                result = await signIn.TwoFactorRecoveryCodeSignInAsync(request.RecoveryCode.Replace(" ", string.Empty, StringComparison.Ordinal));
            }
            else
            {
                return ProblemWithCode(StatusCodes.Status401Unauthorized, "A verification code is required.", ProblemCodes.TwoFactorRequired);
            }

            if (!result.Succeeded && !result.IsLockedOut)
            {
                await audit.WriteAsync(AuditActions.LoginFailed, user.Id, cancellationToken);
                return ProblemWithCode(StatusCodes.Status401Unauthorized, "The verification code is not valid.", ProblemCodes.InvalidTwoFactorCode);
            }
        }

        if (result.IsLockedOut)
        {
            await audit.WriteAsync(AuditActions.LockedOut, user.Id, cancellationToken);
            return ProblemWithCode(StatusCodes.Status401Unauthorized, "The account is temporarily locked. Try again later.", ProblemCodes.LockedOut);
        }

        if (result.IsNotAllowed)
        {
            // Identity refuses unconfirmed accounts before checking the password. Reveal the
            // account's state only to someone who knows the password.
            if (!await users.CheckPasswordAsync(user, request.Password))
            {
                await users.AccessFailedAsync(user);
                await audit.WriteAsync(AuditActions.LoginFailed, user.Id, cancellationToken);
                return ProblemWithCode(StatusCodes.Status401Unauthorized, "The email or password is incorrect.", ProblemCodes.InvalidCredentials);
            }

            return user.EmailConfirmed && confirmation.NeedsGuardianConsent(user)
                ? ProblemWithCode(StatusCodes.Status403Forbidden, "A parent or guardian needs to approve this account first.", ProblemCodes.GuardianConsentRequired)
                : ProblemWithCode(StatusCodes.Status403Forbidden, "Please confirm your email address first.", ProblemCodes.EmailNotConfirmed);
        }

        if (!result.Succeeded)
        {
            await audit.WriteAsync(AuditActions.LoginFailed, user.Id, cancellationToken);
            return ProblemWithCode(StatusCodes.Status401Unauthorized, "The email or password is incorrect.", ProblemCodes.InvalidCredentials);
        }

        await audit.WriteAsync(AuditActions.LoginSucceeded, user.Id, cancellationToken);

        // The sign-in handler has already written the cookie or the token response.
        return new EmptyResult();
    }

    /// <summary>Exchanges a refresh token (mobile) for a new access token and refresh token.</summary>
    [HttpPost("refresh")]
    [AllowAnonymous]
    [ProducesResponseType<AccessTokenResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult> Refresh(RefreshRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var protector = bearerOptions.Get(IdentityConstants.BearerScheme).RefreshTokenProtector;
        var ticket = protector.Unprotect(request.RefreshToken);

        // The security stamp check rejects refresh tokens issued before a password change,
        // MFA change or "sign out everywhere".
        if (ticket?.Properties.ExpiresUtc is not { } expires
            || time.GetUtcNow() >= expires
            || await signIn.ValidateSecurityStampAsync(ticket.Principal) is not { } user)
        {
            return ProblemWithCode(StatusCodes.Status401Unauthorized, "The session has expired. Please sign in again.", ProblemCodes.InvalidRefreshToken);
        }

        var principal = await signIn.CreateUserPrincipalAsync(user);
        return SignIn(principal, IdentityConstants.BearerScheme);
    }

    /// <summary>Ends the web session. Mobile clients simply discard their tokens.</summary>
    [HttpPost("logout")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<ActionResult> Logout(CancellationToken cancellationToken)
    {
        var user = await users.GetUserAsync(User);
        await signIn.SignOutAsync();
        await audit.WriteAsync(AuditActions.Logout, user?.Id, cancellationToken);
        return NoContent();
    }

    /// <summary>Invalidates every session and refresh token of the current user, on all devices.</summary>
    [HttpPost("logout-everywhere")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<ActionResult> LogoutEverywhere(CancellationToken cancellationToken)
    {
        var user = await users.GetUserAsync(User);
        if (user is not null)
        {
            await users.UpdateSecurityStampAsync(user);
            await audit.WriteAsync(AuditActions.LogoutEverywhere, user.Id, cancellationToken);
        }

        await signIn.SignOutAsync();
        return NoContent();
    }

    /// <summary>Sends a password reset link if a confirmed account exists. Always returns 202.</summary>
    [HttpPost("forgot-password")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status202Accepted)]
    public async Task<ActionResult> ForgotPassword(EmailRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var user = await users.FindByEmailAsync(request.Email.Trim());
        if (user is { EmailConfirmed: true, Email: not null })
        {
            var token = await users.GeneratePasswordResetTokenAsync(user);
            await SendAsync(AccountEmailKind.ResetPassword, user, links.ResetPassword(user.Email, token), cancellationToken);
        }

        return Accepted();
    }

    /// <summary>Sets a new password using the code from the reset email. Signs out all existing sessions.</summary>
    [HttpPost("reset-password")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> ResetPassword(ResetPasswordRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var user = await users.FindByEmailAsync(request.Email.Trim());
        var token = AuthLinks.DecodeToken(request.Code);
        if (user is null || token is null)
        {
            return InvalidToken();
        }

        var result = await users.ResetPasswordAsync(user, token, request.NewPassword);
        if (!result.Succeeded)
        {
            return result.Errors.Any(e => e.Code == nameof(IdentityErrorDescriber.InvalidToken))
                ? InvalidToken()
                : IdentityValidationProblem(result, nameof(ResetPasswordRequest.NewPassword));
        }

        await users.ResetAccessFailedCountAsync(user);
        await audit.WriteAsync(AuditActions.PasswordReset, user.Id, cancellationToken);
        await SendAsync(AccountEmailKind.PasswordChanged, user, links.ForgotPassword(), cancellationToken);
        return NoContent();
    }

    /// <summary>A parent or guardian approves a child's account with the code from their email.</summary>
    [HttpPost("guardian-consent")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult> GuardianConsent(GuardianConsentRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var user = await users.FindByIdAsync(request.UserId.ToString());
        var token = AuthLinks.DecodeToken(request.Code);
        if (user is null || token is null || user.GuardianEmail is null)
        {
            return InvalidToken();
        }

        if (user.GuardianConsentedAtUtc is not null)
        {
            return NoContent();
        }

        if (!await users.VerifyUserTokenAsync(user, TokenOptions.DefaultProvider, GuardianConsentPurpose, token))
        {
            return InvalidToken();
        }

        user.GuardianConsentedAtUtc = time.GetUtcNow();
        await users.UpdateAsync(user);
        await audit.WriteAsync(AuditActions.GuardianApproved, user.Id, cancellationToken);
        await SendAsync(AccountEmailKind.GuardianApproved, user, links.SignIn(), cancellationToken);
        return NoContent();
    }

    /// <summary>Sends the approval request to the guardian again. Always returns 202.</summary>
    [HttpPost("resend-guardian-consent")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status202Accepted)]
    public async Task<ActionResult> ResendGuardianConsent(EmailRequest request, CancellationToken cancellationToken)
    {
        await ValidateAsync(request, cancellationToken);
        var user = await users.FindByEmailAsync(request.Email.Trim());
        if (user is { GuardianEmail: not null } && confirmation.NeedsGuardianConsent(user))
        {
            await SendGuardianConsentAsync(user, cancellationToken);
        }

        return Accepted();
    }

    /// <summary>Whether a username can still be chosen (usernames are public handles).</summary>
    [HttpGet("username-available")]
    [AllowAnonymous]
    [ProducesResponseType<UsernameAvailabilityResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<UsernameAvailabilityResponse>> UsernameAvailable([FromQuery] string? username, CancellationToken cancellationToken)
    {
        var value = Clean(username);
        if (value is null || !AccountProfileRules.IsValidUsername(value))
        {
            return Ok(new UsernameAvailabilityResponse(false));
        }

        return Ok(new UsernameAvailabilityResponse(!await UsernameTakenAsync(value, null, cancellationToken)));
    }

    private ObjectResult InvalidToken() =>
        ProblemWithCode(StatusCodes.Status400BadRequest, "The link is invalid or has expired.", ProblemCodes.InvalidToken);

    private static string NormalizeCode(string code) =>
        code.Replace(" ", string.Empty, StringComparison.Ordinal).Replace("-", string.Empty, StringComparison.Ordinal);

    internal const string GuardianConsentPurpose = "GuardianConsent";

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private ObjectResult UsernameTaken() =>
        FieldProblem("username", "This username is already taken.", ProblemCodes.UsernameTaken);

    private Task<bool> UsernameTakenAsync(string username, Guid? exceptUserId, CancellationToken cancellationToken)
    {
        var normalized = AccountProfileRules.NormalizeUsername(username);
        return users.Users.AnyAsync(u => u.NormalizedUsername == normalized && u.Id != exceptUserId, cancellationToken);
    }

    private async Task<ApplicationUser?> FindByEmailOrUsernameAsync(string identifier, CancellationToken cancellationToken)
    {
        var value = identifier.Trim();
        if (value.Contains('@', StringComparison.Ordinal))
        {
            return await users.FindByEmailAsync(value);
        }

        var normalized = AccountProfileRules.NormalizeUsername(value);
        return await users.Users.FirstOrDefaultAsync(u => u.NormalizedUsername == normalized, cancellationToken);
    }

    private async Task SendGuardianConsentAsync(ApplicationUser user, CancellationToken cancellationToken)
    {
        var token = await users.GenerateUserTokenAsync(user, TokenOptions.DefaultProvider, GuardianConsentPurpose);
        await emails.TrySendAsync(AccountEmailKind.GuardianConsent, user.GuardianEmail, user.PreferredLanguage, links.GuardianConsent(user.Id, token), cancellationToken);
    }

    private async Task SendConfirmationAsync(ApplicationUser user, CancellationToken cancellationToken)
    {
        var token = await users.GenerateEmailConfirmationTokenAsync(user);
        await SendAsync(AccountEmailKind.ConfirmEmail, user, links.ConfirmEmail(user.Id, token), cancellationToken);
    }

    // Delivery failures are logged by the dispatcher and never fail the request or reveal whether
    // an account exists; the user can always ask for a new email.
    private Task SendAsync(AccountEmailKind kind, ApplicationUser user, Uri? link, CancellationToken cancellationToken) =>
        emails.TrySendAsync(kind, user.Email, user.PreferredLanguage, link, cancellationToken);
}
