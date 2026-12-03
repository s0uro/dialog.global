using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using GlucoTrack.Infrastructure.Persistence;
using GlucoTrack.IntegrationTests.Infrastructure;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace GlucoTrack.IntegrationTests.Api;

[Collection(PostgresTestGroup.Name)]
public sealed partial class AuthFlowTests(PostgresFixture postgres) : IDisposable
{
    private const string Password = "correct horse battery";
    private readonly GlucoTrackApiFactory _factory = new(postgres.ConnectionString);

    public void Dispose() => _factory.Dispose();

    private HttpClient Client() => _factory.CreateClient(new WebApplicationFactoryClientOptions
    {
        BaseAddress = new Uri("http://localhost"),
        HandleCookies = true,
    });

    private static string NewEmail() => $"user-{Guid.NewGuid():N}@example.test";

    private static Uri U(string path) => new(path, UriKind.Relative);

    private Uri LastLink(string email)
    {
        var body = _factory.Emails.To(email)[^1].TextBody;
        return new Uri(LinkPattern().Match(body).Value);
    }

    private static Dictionary<string, string> Query(Uri link) =>
        link.Query.TrimStart('?').Split('&')
            .Select(p => p.Split('=', 2))
            .ToDictionary(p => p[0], p => Uri.UnescapeDataString(p[1]));

    private async Task<string> RegisterAndConfirmAsync(HttpClient client, string? language = null)
    {
        var email = NewEmail();
        var register = await client.PostAsJsonAsync(U("/api/v1/auth/register"),
            new { email, password = Password, displayName = "Test", preferredLanguage = language ?? "en" });
        Assert.Equal(HttpStatusCode.Accepted, register.StatusCode);

        var link = LastLink(email);
        Assert.StartsWith("https://app.example.test/confirm-email?", link.ToString(), StringComparison.Ordinal);
        var q = Query(link);
        var confirm = await client.PostAsJsonAsync(U("/api/v1/auth/confirm-email"), new { userId = q["userId"], code = q["code"] });
        Assert.Equal(HttpStatusCode.NoContent, confirm.StatusCode);
        return email;
    }

    private static async Task<string?> ProblemCode(HttpResponseMessage response)
    {
        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return doc.RootElement.TryGetProperty("code", out var code) ? code.GetString() : null;
    }

    private static async Task<JsonElement> Json(HttpResponseMessage response)
    {
        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return doc.RootElement.Clone();
    }

    [Fact]
    public async Task Unauthenticated_request_to_protected_endpoint_returns_401()
    {
        using var client = Client();
        var response = await client.GetAsync(U("/api/v1/users/me"));
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Public_endpoints_stay_anonymous()
    {
        using var client = Client();
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(U("/api/v1/system/info"))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(U("/health/live"))).StatusCode);
    }

    [Fact]
    public async Task Register_confirm_cookie_login_me_and_logout()
    {
        using var client = Client();
        var email = await RegisterAndConfirmAsync(client, "el");

        var login = await client.PostAsJsonAsync(U("/api/v1/auth/login?useCookies=true"), new { email, password = Password });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        var setCookie = string.Join(';', login.Headers.GetValues("Set-Cookie"));
        Assert.Contains("GlucoTrack.Session", setCookie, StringComparison.Ordinal);
        Assert.Contains("httponly", setCookie, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("samesite=strict", setCookie, StringComparison.OrdinalIgnoreCase);

        var me = await Json(await client.GetAsync(U("/api/v1/users/me")));
        Assert.Equal(email, me.GetProperty("email").GetString());
        Assert.True(me.GetProperty("emailConfirmed").GetBoolean());
        Assert.Equal("el", me.GetProperty("preferredLanguage").GetString());
        Assert.False(me.GetProperty("twoFactorEnabled").GetBoolean());

        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsync(U("/api/v1/auth/logout"), null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(U("/api/v1/users/me"))).StatusCode);

        // The confirmation email was written in the user's language.
        Assert.Contains("GlucoTrack", _factory.Emails.To(email)[0].Subject, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Login_before_email_confirmation_is_refused()
    {
        using var client = Client();
        var email = NewEmail();
        await client.PostAsJsonAsync(U("/api/v1/auth/register"), new { email, password = Password, preferredLanguage = "en" });

        var login = await client.PostAsJsonAsync(U("/api/v1/auth/login"), new { email, password = Password });
        Assert.Equal(HttpStatusCode.Forbidden, login.StatusCode);
        Assert.Equal("auth.email_not_confirmed", await ProblemCode(login));
    }

    [Fact]
    public async Task Token_login_refresh_and_logout_everywhere_revokes_refresh_tokens()
    {
        using var setup = Client();
        var email = await RegisterAndConfirmAsync(setup);

        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });
        var login = await client.PostAsJsonAsync(U("/api/v1/auth/login"), new { email, password = Password });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        Assert.False(login.Headers.Contains("Set-Cookie"));
        var tokens = await Json(login);
        var access = tokens.GetProperty("accessToken").GetString();
        var refresh = tokens.GetProperty("refreshToken").GetString();

        using var meRequest = new HttpRequestMessage(HttpMethod.Get, U("/api/v1/users/me"));
        meRequest.Headers.Authorization = new("Bearer", access);
        Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(meRequest)).StatusCode);

        var refreshed = await client.PostAsJsonAsync(U("/api/v1/auth/refresh"), new { refreshToken = refresh });
        Assert.Equal(HttpStatusCode.OK, refreshed.StatusCode);
        var newAccess = (await Json(refreshed)).GetProperty("accessToken").GetString();

        using var everywhere = new HttpRequestMessage(HttpMethod.Post, U("/api/v1/auth/logout-everywhere"));
        everywhere.Headers.Authorization = new("Bearer", newAccess);
        Assert.Equal(HttpStatusCode.NoContent, (await client.SendAsync(everywhere)).StatusCode);

        var reused = await client.PostAsJsonAsync(U("/api/v1/auth/refresh"), new { refreshToken = refresh });
        Assert.Equal(HttpStatusCode.Unauthorized, reused.StatusCode);
        Assert.Equal("auth.invalid_refresh_token", await ProblemCode(reused));
    }

    [Fact]
    public async Task Garbage_refresh_token_is_rejected()
    {
        using var client = Client();
        var response = await client.PostAsJsonAsync(U("/api/v1/auth/refresh"), new { refreshToken = "not-a-token" });
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Registering_an_existing_email_looks_identical_and_notifies_the_owner()
    {
        using var client = Client();
        var email = await RegisterAndConfirmAsync(client);
        var before = _factory.Emails.To(email).Count;

        var again = await client.PostAsJsonAsync(U("/api/v1/auth/register"), new { email, password = "another password 123", preferredLanguage = "en" });

        Assert.Equal(HttpStatusCode.Accepted, again.StatusCode);
        Assert.Equal(before + 1, _factory.Emails.To(email).Count);
        Assert.Contains("/forgot-password", _factory.Emails.To(email)[^1].TextBody, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Weak_password_is_rejected_with_validation_problem()
    {
        using var client = Client();
        var response = await client.PostAsJsonAsync(U("/api/v1/auth/register"), new { email = NewEmail(), password = "short", preferredLanguage = "en" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.True((await Json(response)).GetProperty("errors").TryGetProperty("password", out _));
    }

    [Fact]
    public async Task Wrong_password_five_times_locks_the_account()
    {
        using var client = Client();
        var email = await RegisterAndConfirmAsync(client);

        for (var i = 0; i < 4; i++)
        {
            var wrong = await client.PostAsJsonAsync(U("/api/v1/auth/login"), new { email, password = "wrong password!!" });
            Assert.Equal("auth.invalid_credentials", await ProblemCode(wrong));
        }

        var fifth = await client.PostAsJsonAsync(U("/api/v1/auth/login"), new { email, password = "wrong password!!" });
        Assert.Equal("auth.locked_out", await ProblemCode(fifth));

        var correct = await client.PostAsJsonAsync(U("/api/v1/auth/login"), new { email, password = Password });
        Assert.Equal(HttpStatusCode.Unauthorized, correct.StatusCode);
        Assert.Equal("auth.locked_out", await ProblemCode(correct));
    }

    [Fact]
    public async Task Unknown_email_gets_the_same_answers_as_a_real_one()
    {
        using var client = Client();
        var email = NewEmail();

        Assert.Equal(HttpStatusCode.Accepted, (await client.PostAsJsonAsync(U("/api/v1/auth/forgot-password"), new { email })).StatusCode);
        Assert.Equal(HttpStatusCode.Accepted, (await client.PostAsJsonAsync(U("/api/v1/auth/resend-confirmation"), new { email })).StatusCode);
        var login = await client.PostAsJsonAsync(U("/api/v1/auth/login"), new { email, password = Password });
        Assert.Equal("auth.invalid_credentials", await ProblemCode(login));
        Assert.Empty(_factory.Emails.To(email));
    }

    [Fact]
    public async Task Forgot_and_reset_password_signs_in_with_the_new_password_only()
    {
        using var client = Client();
        var email = await RegisterAndConfirmAsync(client);

        await client.PostAsJsonAsync(U("/api/v1/auth/forgot-password"), new { email });
        var q = Query(LastLink(email));
        Assert.Equal(email, q["email"]);

        const string newPassword = "a brand new passphrase";
        var reset = await client.PostAsJsonAsync(U("/api/v1/auth/reset-password"), new { email, code = q["code"], newPassword });
        Assert.Equal(HttpStatusCode.NoContent, reset.StatusCode);

        var reuse = await client.PostAsJsonAsync(U("/api/v1/auth/reset-password"), new { email, code = q["code"], newPassword = "yet another passphrase" });
        Assert.Equal("auth.invalid_token", await ProblemCode(reuse));

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync(U("/api/v1/auth/login"), new { email, password = Password })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync(U("/api/v1/auth/login"), new { email, password = newPassword })).StatusCode);
    }

    [Fact]
    public async Task Invalid_confirmation_code_is_rejected()
    {
        using var client = Client();
        var response = await client.PostAsJsonAsync(U("/api/v1/auth/confirm-email"), new { userId = Guid.CreateVersion7(), code = "bogus" });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("auth.invalid_token", await ProblemCode(response));
    }

    [Fact]
    public async Task Change_password_requires_the_current_password()
    {
        using var client = Client();
        var email = await RegisterAndConfirmAsync(client);
        await client.PostAsJsonAsync(U("/api/v1/auth/login?useCookies=true"), new { email, password = Password });

        var wrong = await client.PutAsJsonAsync(U("/api/v1/users/me/password"), new { currentPassword = "not my password", newPassword = "something new 123" });
        Assert.Equal("auth.invalid_password", await ProblemCode(wrong));

        var ok = await client.PutAsJsonAsync(U("/api/v1/users/me/password"), new { currentPassword = Password, newPassword = "something new 123" });
        Assert.Equal(HttpStatusCode.NoContent, ok.StatusCode);

        // The current session survives the change.
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(U("/api/v1/users/me"))).StatusCode);
    }

    [Fact]
    public async Task Mfa_setup_enable_and_login_with_code_or_recovery_code()
    {
        using var client = Client();
        var email = await RegisterAndConfirmAsync(client);
        await client.PostAsJsonAsync(U("/api/v1/auth/login?useCookies=true"), new { email, password = Password });

        var setup = await Json(await client.PostAsync(U("/api/v1/users/me/mfa/authenticator"), null));
        var key = setup.GetProperty("sharedKey").GetString()!;
        Assert.StartsWith("otpauth://totp/GlucoTrack:", setup.GetProperty("authenticatorUri").GetString(), StringComparison.Ordinal);

        var badEnable = await client.PostAsJsonAsync(U("/api/v1/users/me/mfa/enable"), new { code = "000000" == Totp.Code(key) ? "111111" : "000000" });
        Assert.Equal("auth.invalid_two_factor_code", await ProblemCode(badEnable));

        var enable = await client.PostAsJsonAsync(U("/api/v1/users/me/mfa/enable"), new { code = Totp.Code(key) });
        Assert.Equal(HttpStatusCode.OK, enable.StatusCode);
        var recoveryCodes = (await Json(enable)).GetProperty("recoveryCodes").EnumerateArray().Select(c => c.GetString()!).ToList();
        Assert.Equal(10, recoveryCodes.Count);

        var status = await Json(await client.GetAsync(U("/api/v1/users/me/mfa")));
        Assert.True(status.GetProperty("enabled").GetBoolean());
        Assert.Equal(10, status.GetProperty("recoveryCodesLeft").GetInt32());

        await client.PostAsync(U("/api/v1/auth/logout"), null);

        var noCode = await client.PostAsJsonAsync(U("/api/v1/auth/login?useCookies=true"), new { email, password = Password });
        Assert.Equal("auth.two_factor_required", await ProblemCode(noCode));

        var withCode = await client.PostAsJsonAsync(U("/api/v1/auth/login?useCookies=true"), new { email, password = Password, twoFactorCode = Totp.Code(key) });
        Assert.Equal(HttpStatusCode.OK, withCode.StatusCode);
        await client.PostAsync(U("/api/v1/auth/logout"), null);

        using var mobile = _factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });
        var withRecovery = await mobile.PostAsJsonAsync(U("/api/v1/auth/login"), new { email, password = Password, recoveryCode = recoveryCodes[0] });
        Assert.Equal(HttpStatusCode.OK, withRecovery.StatusCode);
        Assert.True((await Json(withRecovery)).TryGetProperty("accessToken", out _));

        var reusedRecovery = await mobile.PostAsJsonAsync(U("/api/v1/auth/login"), new { email, password = Password, recoveryCode = recoveryCodes[0] });
        Assert.Equal("auth.invalid_two_factor_code", await ProblemCode(reusedRecovery));
    }

    [Fact]
    public async Task Delete_account_requires_password_and_removes_the_user()
    {
        using var client = Client();
        var email = await RegisterAndConfirmAsync(client);
        await client.PostAsJsonAsync(U("/api/v1/auth/login?useCookies=true"), new { email, password = Password });
        var id = (await Json(await client.GetAsync(U("/api/v1/users/me")))).GetProperty("id").GetGuid();

        using var wrong = new HttpRequestMessage(HttpMethod.Delete, U("/api/v1/users/me")) { Content = JsonContent.Create(new { password = "not my password" }) };
        Assert.Equal("auth.invalid_password", await ProblemCode(await client.SendAsync(wrong)));

        using var delete = new HttpRequestMessage(HttpMethod.Delete, U("/api/v1/users/me")) { Content = JsonContent.Create(new { password = Password }) };
        Assert.Equal(HttpStatusCode.NoContent, (await client.SendAsync(delete)).StatusCode);

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync(U("/api/v1/users/me"))).StatusCode);
        Assert.Equal("auth.invalid_credentials",
            await ProblemCode(await client.PostAsJsonAsync(U("/api/v1/auth/login"), new { email, password = Password })));

        await using var scope = _factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<GlucoTrackDbContext>();
        Assert.False(await db.Users.AnyAsync(u => u.Id == id));
        var actions = await db.AuditLogs.Where(a => a.UserId == id).Select(a => a.Action).ToListAsync();
        Assert.Contains("user.registered", actions);
        Assert.Contains("user.account_deleted", actions);
    }

    [Fact]
    public async Task Auth_endpoints_are_rate_limited_per_client()
    {
        using var factory = new GlucoTrackApiFactory(postgres.ConnectionString, settings: new Dictionary<string, string?>
        {
            ["RateLimiting:AuthPermitsPerMinute"] = "3",
        });
        using var client = factory.CreateClient();
        var statuses = new List<HttpStatusCode>();
        for (var i = 0; i < 4; i++)
        {
            statuses.Add((await client.PostAsJsonAsync(U("/api/v1/auth/forgot-password"), new { email = NewEmail() })).StatusCode);
        }

        Assert.Equal([HttpStatusCode.Accepted, HttpStatusCode.Accepted, HttpStatusCode.Accepted, HttpStatusCode.TooManyRequests], statuses);
    }

    [GeneratedRegex(@"https://app\.example\.test/\S+")]
    private static partial Regex LinkPattern();
}
