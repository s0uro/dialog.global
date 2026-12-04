using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using GlucoTrack.IntegrationTests.Infrastructure;
using Microsoft.AspNetCore.Mvc.Testing;

namespace GlucoTrack.IntegrationTests.Api;

/// <summary>Regression tests for the security audit findings (docs/security/VULNERABILITY_REGISTER.md).</summary>
[Collection(PostgresTestGroup.Name)]
public sealed partial class SecurityHardeningTests(PostgresFixture postgres)
{
    private const string Password = "correct horse battery";

    private static Uri U(string path) => new(path, UriKind.Relative);

    private static string NewEmail() => $"user-{Guid.NewGuid():N}@example.test";

    private static async Task<string?> ProblemCode(HttpResponseMessage response)
    {
        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return doc.RootElement.TryGetProperty("code", out var code) ? code.GetString() : null;
    }

    private static HttpClient CookieClient(GlucoTrackApiFactory factory) =>
        factory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("http://localhost"), HandleCookies = true });

    private static async Task<string> RegisterConfirmAndSignInAsync(GlucoTrackApiFactory factory, HttpClient client)
    {
        var email = NewEmail();
        Assert.Equal(HttpStatusCode.Accepted, (await client.PostAsJsonAsync(U("/api/v1/auth/register"), new { email, password = Password, preferredLanguage = "en" })).StatusCode);
        var link = new Uri(LinkPattern().Match(factory.Emails.To(email)[^1].TextBody).Value);
        var q = link.Query.TrimStart('?').Split('&').Select(p => p.Split('=', 2)).ToDictionary(p => p[0], p => Uri.UnescapeDataString(p[1]));
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync(U("/api/v1/auth/confirm-email"), new { userId = q["userId"], code = q["code"] })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync(U("/api/v1/auth/login?useCookies=true"), new { email, password = Password })).StatusCode);
        return email;
    }

    // SEC-001: forged X-Forwarded-For values give every request a new "client address", which
    // sidesteps the per-address limit; the shared auth budget still applies.
    [Fact]
    public async Task Forged_forwarded_addresses_do_not_bypass_the_auth_rate_limit()
    {
        using var factory = new GlucoTrackApiFactory(postgres.ConnectionString, settings: new Dictionary<string, string?>
        {
            ["ReverseProxy:TrustForwardedHeaders"] = "true",
            ["ReverseProxy:ForwardLimit"] = "2",
            ["RateLimiting:AuthPermitsPerMinute"] = "2",
            ["RateLimiting:AuthGlobalPermitsPerMinute"] = "5",
        });
        using var client = factory.CreateClient();
        var statuses = new List<HttpStatusCode>();
        for (var i = 1; i <= 6; i++)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, U("/api/v1/auth/forgot-password"))
            {
                Content = JsonContent.Create(new { email = NewEmail() }),
            };
            request.Headers.Add("X-Forwarded-For", $"203.0.113.{i}, 198.51.100.{i}");
            statuses.Add((await client.SendAsync(request)).StatusCode);
        }

        // Per-address limit (2) alone would allow all six; the shared budget (5) stops the sixth.
        Assert.Equal([.. Enumerable.Repeat(HttpStatusCode.Accepted, 5), HttpStatusCode.TooManyRequests], statuses);
    }

    [Fact]
    public async Task Shared_auth_budget_does_not_limit_other_endpoints()
    {
        using var factory = new GlucoTrackApiFactory(postgres.ConnectionString, settings: new Dictionary<string, string?>
        {
            ["RateLimiting:AuthGlobalPermitsPerMinute"] = "1",
        });
        using var client = factory.CreateClient();
        for (var i = 0; i < 5; i++)
        {
            Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(U("/api/v1/system/info"))).StatusCode);
        }
    }

    // SEC-002: one address cannot be flooded with account emails; callers see no difference.
    [Fact]
    public async Task Anonymous_account_emails_are_limited_per_recipient_with_identical_answers()
    {
        using var factory = new GlucoTrackApiFactory(postgres.ConnectionString);
        using var client = CookieClient(factory);
        var email = await RegisterConfirmAndSignInAsync(factory, client); // 1 confirmation email

        for (var i = 0; i < 6; i++)
        {
            Assert.Equal(HttpStatusCode.Accepted, (await client.PostAsJsonAsync(U("/api/v1/auth/forgot-password"), new { email })).StatusCode);
        }

        var throttled = factory.Emails.To(email).Count(m => m.TextBody.Contains("/reset-password?", StringComparison.Ordinal)
            || m.TextBody.Contains("/confirm-email?", StringComparison.Ordinal));
        Assert.Equal(3, throttled); // confirmation + 2 resets, then the hourly limit
        // Other account emails (here the welcome email) are not affected.
        Assert.True(factory.Emails.To(email).Count > throttled);
    }

    // SEC-004: re-entering the password on a signed-in session counts toward lockout.
    [Fact]
    public async Task Wrong_password_confirmations_lock_the_account()
    {
        using var factory = new GlucoTrackApiFactory(postgres.ConnectionString, settings: new Dictionary<string, string?>
        {
            ["RateLimiting:PasswordConfirmationsPer15Minutes"] = "100",
        });
        using var client = CookieClient(factory);
        var email = await RegisterConfirmAndSignInAsync(factory, client);

        var codes = new List<string?>();
        for (var i = 0; i < 5; i++)
        {
            codes.Add(await ProblemCode(await client.PostAsJsonAsync(U("/api/v1/users/me/mfa/disable"), new { password = "not my password" })));
        }

        Assert.Equal(["auth.invalid_password", "auth.invalid_password", "auth.invalid_password", "auth.invalid_password", "auth.locked_out"], codes);
        // Even the right password is refused while locked, and sign-in is locked too.
        using var delete = new HttpRequestMessage(HttpMethod.Delete, U("/api/v1/users/me")) { Content = JsonContent.Create(new { password = Password }) };
        Assert.Equal("auth.locked_out", await ProblemCode(await client.SendAsync(delete)));
        using var fresh = factory.CreateClient();
        Assert.Equal("auth.locked_out", await ProblemCode(await fresh.PostAsJsonAsync(U("/api/v1/auth/login"), new { email, password = Password })));
    }

    [Fact]
    public async Task Change_password_with_wrong_current_password_counts_toward_lockout()
    {
        using var factory = new GlucoTrackApiFactory(postgres.ConnectionString, settings: new Dictionary<string, string?>
        {
            ["RateLimiting:PasswordConfirmationsPer15Minutes"] = "100",
        });
        using var client = CookieClient(factory);
        await RegisterConfirmAndSignInAsync(factory, client);

        string? last = null;
        for (var i = 0; i < 5; i++)
        {
            last = await ProblemCode(await client.PutAsJsonAsync(U("/api/v1/users/me/password"), new { currentPassword = "not my password", newPassword = "another long passphrase" }));
        }

        Assert.Equal("auth.locked_out", last);
    }

    [Fact]
    public async Task Password_confirmations_are_rate_limited_per_user()
    {
        using var factory = new GlucoTrackApiFactory(postgres.ConnectionString, settings: new Dictionary<string, string?>
        {
            ["RateLimiting:PasswordConfirmationsPer15Minutes"] = "2",
        });
        using var client = CookieClient(factory);
        await RegisterConfirmAndSignInAsync(factory, client);

        var statuses = new List<HttpStatusCode>();
        for (var i = 0; i < 3; i++)
        {
            statuses.Add((await client.PostAsJsonAsync(U("/api/v1/users/me/mfa/recovery-codes"), new { password = "not my password" })).StatusCode);
        }

        Assert.Equal([HttpStatusCode.BadRequest, HttpStatusCode.BadRequest, HttpStatusCode.TooManyRequests], statuses);
    }

    // SEC-003: account emails are sent after the response, so timing does not reveal accounts.
    [Fact]
    public async Task Account_emails_are_delivered_in_the_background()
    {
        using var factory = new GlucoTrackApiFactory(postgres.ConnectionString, settings: new Dictionary<string, string?> { ["Email:SendInline"] = "false" });
        using var client = factory.CreateClient();
        var email = NewEmail();
        Assert.Equal(HttpStatusCode.Accepted, (await client.PostAsJsonAsync(U("/api/v1/auth/register"), new { email, password = Password, preferredLanguage = "en" })).StatusCode);

        var deadline = DateTime.UtcNow.AddSeconds(10);
        while (factory.Emails.To(email).Count == 0 && DateTime.UtcNow < deadline)
        {
            await Task.Delay(50);
        }

        Assert.Single(factory.Emails.To(email));
    }

    [GeneratedRegex(@"https://app\.example\.test/\S+")]
    private static partial Regex LinkPattern();
}
