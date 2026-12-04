using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using GlucoTrack.IntegrationTests.Infrastructure;
using Microsoft.AspNetCore.Mvc.Testing;

namespace GlucoTrack.IntegrationTests.Api;

/// <summary>Usernames, profile fields, strong passwords and guardian approval for children.</summary>
[Collection(PostgresTestGroup.Name)]
public sealed partial class AccountProfileTests(PostgresFixture postgres) : IDisposable
{
    private const string Password = "violet lantern river";
    private readonly GlucoTrackApiFactory _factory = new(postgres.ConnectionString);

    public void Dispose() => _factory.Dispose();

    private static Uri U(string path) => new(path, UriKind.Relative);

    private static string NewEmail() => $"user-{Guid.NewGuid():N}@example.test";

    private static string NewUsername() => $"u{Guid.NewGuid():N}"[..20];

    private static DateOnly YearsAgo(int years) => DateOnly.FromDateTime(DateTime.UtcNow).AddYears(-years);

    private HttpClient Client() => _factory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("http://localhost"), HandleCookies = true });

    private static async Task<JsonElement> Json(HttpResponseMessage response)
    {
        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return doc.RootElement.Clone();
    }

    private static async Task<string?> Code(HttpResponseMessage response) =>
        (await Json(response)).TryGetProperty("code", out var code) ? code.GetString() : null;

    private Dictionary<string, string> LinkQuery(string recipient, string path)
    {
        var body = _factory.Emails.To(recipient).Last(m => m.TextBody.Contains(path, StringComparison.Ordinal)).TextBody;
        var link = new Uri(LinkPattern().Match(body[body.IndexOf("https://app.example.test/" + path, StringComparison.Ordinal)..]).Value);
        return link.Query.TrimStart('?').Split('&').Select(p => p.Split('=', 2)).ToDictionary(p => p[0], p => Uri.UnescapeDataString(p[1]));
    }

    private async Task ConfirmAsync(HttpClient client, string email)
    {
        var q = LinkQuery(email, "confirm-email");
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync(U("/api/v1/auth/confirm-email"), new { userId = q["userId"], code = q["code"] })).StatusCode);
    }

    private static object Adult(string email, string username, string password = Password) => new
    {
        email, password, preferredLanguage = "el", username, firstName = "Ελένη", lastName = "Παπαδοπούλου",
        phoneNumber = "+30 690 000 0000", dateOfBirth = YearsAgo(30),
    };

    [Fact]
    public async Task Full_profile_is_saved_and_the_username_can_be_used_to_sign_in()
    {
        using var client = Client();
        var (email, username) = (NewEmail(), NewUsername());
        Assert.Equal(HttpStatusCode.Accepted, (await client.PostAsJsonAsync(U("/api/v1/auth/register"), Adult(email, username))).StatusCode);
        await ConfirmAsync(client, email);

        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync(U("/api/v1/auth/login?useCookies=true"), new { email = username.ToUpperInvariant(), password = Password })).StatusCode);
        var me = await Json(await client.GetAsync(U("/api/v1/users/me")));
        Assert.Equal(username, me.GetProperty("username").GetString());
        Assert.Equal("Ελένη", me.GetProperty("firstName").GetString());
        Assert.Equal("Παπαδοπούλου", me.GetProperty("lastName").GetString());
        Assert.Equal("+306900000000", me.GetProperty("phoneNumber").GetString());
        Assert.Equal(YearsAgo(30).ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture), me.GetProperty("dateOfBirth").GetString());
    }

    [Fact]
    public async Task Usernames_are_unique_ignoring_case_without_revealing_registered_emails()
    {
        using var client = Client();
        var username = NewUsername();
        var taken = NewEmail();
        Assert.Equal(HttpStatusCode.Accepted, (await client.PostAsJsonAsync(U("/api/v1/auth/register"), Adult(taken, username))).StatusCode);

        // Same answer whether the email is new or already registered.
        foreach (var email in new[] { NewEmail(), taken })
        {
            var response = await client.PostAsJsonAsync(U("/api/v1/auth/register"), Adult(email, username.ToUpperInvariant()));
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            Assert.Equal("auth.username_taken", await Code(response));
        }

        Assert.False((await Json(await client.GetAsync(U($"/api/v1/auth/username-available?username={username}")))).GetProperty("available").GetBoolean());
        Assert.True((await Json(await client.GetAsync(U($"/api/v1/auth/username-available?username={NewUsername()}")))).GetProperty("available").GetBoolean());
        Assert.False((await Json(await client.GetAsync(U("/api/v1/auth/username-available?username=admin")))).GetProperty("available").GetBoolean());
    }

    [Theory]
    [InlineData("password123", "PasswordTooCommon")]
    [InlineData("qwertyuiop", "PasswordTooCommon")]
    [InlineData("aaaaaaaaaaaa", "PasswordTooSimple")]
    [InlineData("abcdefghijklm", "PasswordTooSimple")]
    public async Task Weak_passwords_are_rejected_with_a_reason(string password, string code)
    {
        using var client = Client();
        var response = await client.PostAsJsonAsync(U("/api/v1/auth/register"), Adult(NewEmail(), NewUsername(), password));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = (await Json(response)).GetProperty("identityErrors").EnumerateArray().Select(e => e.GetString()).ToList();
        Assert.Contains(code, errors);
    }

    [Fact]
    public async Task Password_containing_the_username_is_rejected()
    {
        using var client = Client();
        var username = NewUsername();
        var response = await client.PostAsJsonAsync(U("/api/v1/auth/register"), Adult(NewEmail(), username, $"my {username} secret"));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("PasswordContainsPersonalInfo", (await Json(response)).GetProperty("identityErrors").EnumerateArray().Select(e => e.GetString()));
    }

    [Theory]
    [InlineData("phoneNumber", "6900000000")]
    [InlineData("username", "ab")]
    [InlineData("username", "bad name")]
    [InlineData("firstName", "R2D2")]
    public async Task Invalid_profile_values_are_rejected(string field, string value)
    {
        using var client = Client();
        var body = new Dictionary<string, object?>
        {
            ["email"] = NewEmail(), ["password"] = Password, ["preferredLanguage"] = "en",
            ["username"] = NewUsername(), ["firstName"] = "Anna", ["lastName"] = "Smith", [field] = value,
        };
        var response = await client.PostAsJsonAsync(U("/api/v1/auth/register"), body);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.True((await Json(response)).GetProperty("errors").TryGetProperty(field, out _));
    }

    [Fact]
    public async Task A_child_needs_a_guardian_who_approves_the_account_before_sign_in()
    {
        using var client = Client();
        var (email, guardian) = (NewEmail(), NewEmail());
        var child = new { email, password = Password, preferredLanguage = "en", username = NewUsername(), firstName = "Nikos", lastName = "K", dateOfBirth = YearsAgo(12) };

        var missing = await client.PostAsJsonAsync(U("/api/v1/auth/register"), child);
        Assert.Equal(HttpStatusCode.BadRequest, missing.StatusCode);
        Assert.True((await Json(missing)).GetProperty("errors").TryGetProperty("guardianEmail", out _));

        var self = await client.PostAsJsonAsync(U("/api/v1/auth/register"), new { child.email, child.password, child.preferredLanguage, child.dateOfBirth, guardianEmail = email });
        Assert.Equal(HttpStatusCode.BadRequest, self.StatusCode);

        Assert.Equal(HttpStatusCode.Accepted, (await client.PostAsJsonAsync(U("/api/v1/auth/register"), new { child.email, child.password, child.preferredLanguage, child.username, child.firstName, child.lastName, child.dateOfBirth, guardianEmail = guardian })).StatusCode);
        await ConfirmAsync(client, email);

        Assert.Equal("auth.invalid_credentials", await Code(await client.PostAsJsonAsync(U("/api/v1/auth/login"), new { email, password = "wrong password here" })));
        Assert.Equal("auth.guardian_consent_required", await Code(await client.PostAsJsonAsync(U("/api/v1/auth/login"), new { email, password = Password })));

        var q = LinkQuery(guardian, "guardian-consent");
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(U("/api/v1/auth/guardian-consent"), new { userId = q["userId"], code = "AAAA" })).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync(U("/api/v1/auth/guardian-consent"), new { userId = q["userId"], code = q["code"] })).StatusCode);

        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync(U("/api/v1/auth/login?useCookies=true"), new { email, password = Password })).StatusCode);
        Assert.Contains(_factory.Emails.To(email), m => m.Subject.Contains("approved", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task Adults_and_users_without_a_birth_date_need_no_guardian()
    {
        using var client = Client();
        var email = NewEmail();
        Assert.Equal(HttpStatusCode.Accepted, (await client.PostAsJsonAsync(U("/api/v1/auth/register"), new { email, password = Password, preferredLanguage = "en" })).StatusCode);
        await ConfirmAsync(client, email);
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync(U("/api/v1/auth/login?useCookies=true"), new { email, password = Password })).StatusCode);
    }

    [Fact]
    public async Task Profile_can_be_updated_but_a_taken_username_is_refused()
    {
        using var client = Client();
        var (email, other) = (NewEmail(), NewUsername());
        Assert.Equal(HttpStatusCode.Accepted, (await client.PostAsJsonAsync(U("/api/v1/auth/register"), Adult(NewEmail(), other))).StatusCode);
        Assert.Equal(HttpStatusCode.Accepted, (await client.PostAsJsonAsync(U("/api/v1/auth/register"), Adult(email, NewUsername()))).StatusCode);
        await ConfirmAsync(client, email);
        await client.PostAsJsonAsync(U("/api/v1/auth/login?useCookies=true"), new { email, password = Password });

        var conflict = await client.PutAsJsonAsync(U("/api/v1/users/me/profile"), new { username = other, firstName = "A", lastName = "B", preferredLanguage = "en" });
        Assert.Equal("auth.username_taken", await Code(conflict));

        var mine = NewUsername();
        var ok = await client.PutAsJsonAsync(U("/api/v1/users/me/profile"), new { username = mine, firstName = "Maria", lastName = "Georgiou", phoneNumber = (string?)null, displayName = "Maria", preferredLanguage = "en" });
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        var me = await Json(ok);
        Assert.Equal(mine, me.GetProperty("username").GetString());
        Assert.Equal("Georgiou", me.GetProperty("lastName").GetString());
        Assert.False(me.TryGetProperty("phoneNumber", out _));
        Assert.True(me.TryGetProperty("dateOfBirth", out _)); // unchanged
    }

    [Fact]
    public async Task Required_profile_mode_rejects_registration_without_profile_fields()
    {
        using var factory = new GlucoTrackApiFactory(postgres.ConnectionString, settings: new Dictionary<string, string?> { ["Registration:RequireProfile"] = "true" });
        using var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync(U("/api/v1/auth/register"), new { email = NewEmail(), password = Password, preferredLanguage = "en" });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = (await Json(response)).GetProperty("errors");
        foreach (var field in new[] { "username", "firstName", "lastName", "dateOfBirth" })
        {
            Assert.True(errors.TryGetProperty(field, out _), field);
        }
    }

    [GeneratedRegex(@"https://app\.example\.test/\S+")]
    private static partial Regex LinkPattern();
}
