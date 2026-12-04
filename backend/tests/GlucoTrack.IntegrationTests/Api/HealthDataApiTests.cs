using System.Globalization;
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

/// <summary>Phase 2 and 3 endpoints: profile, preferences, consents, glucose, meals and dashboard.</summary>
[Collection(PostgresTestGroup.Name)]
public sealed partial class HealthDataApiTests(PostgresFixture postgres) : IDisposable
{
    private const string Password = "correct horse battery";
    private readonly GlucoTrackApiFactory _factory = new(postgres.ConnectionString);

    public void Dispose() => _factory.Dispose();

    private static Uri U(string path) => new(path, UriKind.Relative);

    private static string Iso(DateTimeOffset value) => Uri.EscapeDataString(value.ToString("o", CultureInfo.InvariantCulture));

    /// <summary>Registers, confirms and signs in a new user with a cookie session.</summary>
    private async Task<(HttpClient Client, string Email)> SignedInUserAsync()
    {
        var client = _factory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("http://localhost"), HandleCookies = true });
        var email = $"user-{Guid.NewGuid():N}@example.test";
        var register = await client.PostAsJsonAsync(U("/api/v1/auth/register"), new { email, password = Password, displayName = "Test", preferredLanguage = "en" });
        Assert.Equal(HttpStatusCode.Accepted, register.StatusCode);
        var link = new Uri(LinkPattern().Match(_factory.Emails.To(email)[^1].TextBody).Value);
        var query = link.Query.TrimStart('?').Split('&').Select(p => p.Split('=', 2)).ToDictionary(p => p[0], p => Uri.UnescapeDataString(p[1]));
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync(U("/api/v1/auth/confirm-email"), new { userId = query["userId"], code = query["code"] })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync(U("/api/v1/auth/login?useCookies=true"), new { email, password = Password })).StatusCode);
        return (client, email);
    }

    private static async Task<JsonElement> Json(HttpResponseMessage response)
    {
        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return doc.RootElement.Clone();
    }

    /// <summary>The API omits null properties, so absent and null mean the same.</summary>
    private static bool IsNullOrMissing(JsonElement element, string name) =>
        !element.TryGetProperty(name, out var value) || value.ValueKind == JsonValueKind.Null;

    private static async Task<JsonElement> CreateReading(HttpClient client, decimal value, string unit, DateTimeOffset at, string context = "unspecified")
    {
        var response = await client.PostAsJsonAsync(U("/api/v1/glucose-readings"), new { value, unit, measuredAt = at, context });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await Json(response);
    }

    [Fact]
    public async Task Health_endpoints_require_authentication()
    {
        using var anonymous = _factory.CreateClient();
        foreach (var path in new[] { "/api/v1/glucose-readings", "/api/v1/meals", "/api/v1/dashboard", "/api/v1/users/me/preferences", "/api/v1/users/me/consents" })
        {
            Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync(U(path))).StatusCode);
        }
    }

    [Fact]
    public async Task Preferences_default_then_update_in_mmol_and_reject_invalid_values()
    {
        var (client, _) = await SignedInUserAsync();
        using var _c = client;

        var defaults = await Json(await client.GetAsync(U("/api/v1/users/me/preferences")));
        Assert.Equal("mgPerDl", defaults.GetProperty("glucoseUnit").GetString());
        Assert.Equal(70m, defaults.GetProperty("targetLow").GetDecimal());
        Assert.Equal(180m, defaults.GetProperty("targetHigh").GetDecimal());

        var updated = await client.PutAsJsonAsync(U("/api/v1/users/me/preferences"), new { glucoseUnit = "mmolPerL", targetLow = 3.9m, targetHigh = 10.0m, timeZone = "Europe/Athens" });
        Assert.Equal(HttpStatusCode.OK, updated.StatusCode);
        var body = await Json(updated);
        Assert.Equal(3.9m, body.GetProperty("targetLow").GetDecimal());
        Assert.Equal(10.0m, body.GetProperty("targetHigh").GetDecimal());
        Assert.Equal(70.26m, body.GetProperty("targetLowMgPerDl").GetDecimal());
        Assert.Equal("Europe/Athens", body.GetProperty("timeZone").GetString());

        Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync(U("/api/v1/users/me/preferences"), new { glucoseUnit = "mgPerDl", targetLow = 70, targetHigh = 180, timeZone = "Mars/Olympus" })).StatusCode);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, (await client.PutAsJsonAsync(U("/api/v1/users/me/preferences"), new { glucoseUnit = "mgPerDl", targetLow = 40, targetHigh = 180, timeZone = "UTC" })).StatusCode);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, (await client.PutAsJsonAsync(U("/api/v1/users/me/preferences"), new { glucoseUnit = "mgPerDl", targetLow = 100, targetHigh = 110, timeZone = "UTC" })).StatusCode);
    }

    [Fact]
    public async Task Health_profile_updates_and_rejects_diagnosis_before_birth()
    {
        var (client, _) = await SignedInUserAsync();
        using var _c = client;

        var ok = await client.PutAsJsonAsync(U("/api/v1/users/me/health-profile"), new { diabetesType = "type1", diagnosisYear = 2010, birthYear = 1995, usesInsulin = true, usesGlucoseMonitor = false });
        Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        var profile = await Json(await client.GetAsync(U("/api/v1/users/me/health-profile")));
        Assert.Equal("type1", profile.GetProperty("diabetesType").GetString());
        Assert.True(profile.GetProperty("usesInsulin").GetBoolean());

        var bad = await client.PutAsJsonAsync(U("/api/v1/users/me/health-profile"), new { diabetesType = "type2", diagnosisYear = 1990, birthYear = 1995, usesInsulin = false, usesGlucoseMonitor = false });
        Assert.Equal(HttpStatusCode.UnprocessableEntity, bad.StatusCode);
    }

    [Fact]
    public async Task Consents_are_append_only_and_the_latest_decision_wins()
    {
        var (client, _) = await SignedInUserAsync();
        using var _c = client;

        Assert.Equal(HttpStatusCode.Created, (await client.PostAsJsonAsync(U("/api/v1/users/me/consents"), new { type = "healthDataProcessing", version = "2026-12-01", granted = true })).StatusCode);
        Assert.Equal(HttpStatusCode.Created, (await client.PostAsJsonAsync(U("/api/v1/users/me/consents"), new { type = "healthDataProcessing", version = "2026-12-01", granted = false })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(U("/api/v1/users/me/consents"), new { type = "privacyPolicy", version = "<script>", granted = true })).StatusCode);

        var current = await Json(await client.GetAsync(U("/api/v1/users/me/consents")));
        Assert.Equal(1, current.GetArrayLength());
        Assert.False(current[0].GetProperty("granted").GetBoolean());
        Assert.Equal(2, (await Json(await client.GetAsync(U("/api/v1/users/me/consents/history")))).GetArrayLength());
    }

    [Fact]
    public async Task Glucose_reading_lifecycle_with_validation()
    {
        var (client, _) = await SignedInUserAsync();
        using var _c = client;
        var at = DateTimeOffset.UtcNow.AddMinutes(-30);

        var created = await CreateReading(client, 112m, "mgPerDl", at, "beforeMeal");
        var id = created.GetProperty("id").GetGuid();
        Assert.Equal(112m, created.GetProperty("displayValue").GetDecimal());
        Assert.Equal("inRange", created.GetProperty("rangeStatus").GetString());
        Assert.Equal("manual", created.GetProperty("source").GetString());

        var updated = await client.PutAsJsonAsync(U($"/api/v1/glucose-readings/{id}"), new { value = 10.5m, unit = "mmolPerL", measuredAt = at, context = "afterMeal", note = "pasta" });
        Assert.Equal(HttpStatusCode.OK, updated.StatusCode);
        var corrected = await Json(updated);
        Assert.Equal(10.5m, corrected.GetProperty("value").GetDecimal());
        Assert.Equal(189m, corrected.GetProperty("displayValue").GetDecimal());
        Assert.Equal("above", corrected.GetProperty("rangeStatus").GetString());
        Assert.False(IsNullOrMissing(corrected, "updatedAtUtc"));

        var list = await Json(await client.GetAsync(U("/api/v1/glucose-readings?context=afterMeal")));
        Assert.Equal(1, list.GetProperty("totalCount").GetInt32());

        Assert.Equal(HttpStatusCode.UnprocessableEntity, (await client.PostAsJsonAsync(U("/api/v1/glucose-readings"), new { value = 5m, unit = "mgPerDl", measuredAt = at, context = "fasting" })).StatusCode);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, (await client.PostAsJsonAsync(U("/api/v1/glucose-readings"), new { value = 100m, unit = "mgPerDl", measuredAt = DateTimeOffset.UtcNow.AddHours(2), context = "fasting" })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync(U("/api/v1/glucose-readings?pageSize=500"))).StatusCode);

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync(U($"/api/v1/glucose-readings/{id}"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(U($"/api/v1/glucose-readings/{id}"))).StatusCode);
    }

    [Fact]
    public async Task Users_cannot_see_or_change_each_others_readings()
    {
        var (alice, _) = await SignedInUserAsync();
        var (bob, _) = await SignedInUserAsync();
        using var _a = alice;
        using var _b = bob;
        var reading = await CreateReading(alice, 140m, "mgPerDl", DateTimeOffset.UtcNow.AddMinutes(-5));
        var id = reading.GetProperty("id").GetGuid();

        Assert.Equal(HttpStatusCode.NotFound, (await bob.GetAsync(U($"/api/v1/glucose-readings/{id}"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await bob.PutAsJsonAsync(U($"/api/v1/glucose-readings/{id}"), new { value = 90m, unit = "mgPerDl", measuredAt = DateTimeOffset.UtcNow.AddMinutes(-5), context = "fasting" })).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await bob.DeleteAsync(U($"/api/v1/glucose-readings/{id}"))).StatusCode);
        Assert.Equal(0, (await Json(await bob.GetAsync(U("/api/v1/glucose-readings")))).GetProperty("totalCount").GetInt32());
        Assert.Equal(140m, (await Json(await alice.GetAsync(U($"/api/v1/glucose-readings/{id}")))).GetProperty("value").GetDecimal());
    }

    [Fact]
    public async Task Users_cannot_see_or_change_each_others_meals()
    {
        var (alice, _) = await SignedInUserAsync();
        var (bob, _) = await SignedInUserAsync();
        using var _a = alice;
        using var _b = bob;
        var at = DateTimeOffset.UtcNow.AddMinutes(-30);
        var create = await alice.PostAsJsonAsync(U("/api/v1/meals"), new { eatenAt = at, type = "lunch", items = new[] { new { name = "Rice", carbohydratesGrams = 45m } } });
        Assert.Equal(HttpStatusCode.Created, create.StatusCode);
        var id = (await Json(create)).GetProperty("id").GetGuid();

        Assert.Equal(HttpStatusCode.NotFound, (await bob.GetAsync(U($"/api/v1/meals/{id}"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await bob.PutAsJsonAsync(U($"/api/v1/meals/{id}"), new { eatenAt = at, type = "snack", items = new[] { new { name = "X", carbohydratesGrams = 1m } } })).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await bob.DeleteAsync(U($"/api/v1/meals/{id}"))).StatusCode);
        Assert.Equal(0, (await Json(await bob.GetAsync(U("/api/v1/meals")))).GetProperty("totalCount").GetInt32());
        Assert.Equal(0, (await Json(await bob.GetAsync(U("/api/v1/meals/daily-totals")))).GetProperty("mealCount").GetInt32());
        Assert.Equal(0, (await Json(await bob.GetAsync(U("/api/v1/dashboard")))).GetProperty("todayNutrition").GetProperty("mealCount").GetInt32());

        var mine = await Json(await alice.GetAsync(U($"/api/v1/meals/{id}")));
        Assert.Equal("lunch", mine.GetProperty("type").GetString());
    }

    [Fact]
    public async Task Profile_preferences_consents_and_dashboard_belong_to_the_caller_only()
    {
        var (alice, _) = await SignedInUserAsync();
        var (bob, _) = await SignedInUserAsync();
        using var _a = alice;
        using var _b = bob;

        Assert.Equal(HttpStatusCode.OK, (await alice.PutAsJsonAsync(U("/api/v1/users/me/health-profile"), new { diabetesType = "type1", diagnosisYear = 2010, birthYear = 1990, usesInsulin = true, usesGlucoseMonitor = true })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await alice.PutAsJsonAsync(U("/api/v1/users/me/preferences"), new { glucoseUnit = "mmolPerL", targetLow = 4.0m, targetHigh = 9.0m, timeZone = "Europe/Athens" })).StatusCode);
        Assert.Equal(HttpStatusCode.Created, (await alice.PostAsJsonAsync(U("/api/v1/users/me/consents"), new { type = "productEmails", granted = true, version = "2026-12" })).StatusCode);
        await CreateReading(alice, 150m, "mgPerDl", DateTimeOffset.UtcNow.AddMinutes(-10));

        var profile = await Json(await bob.GetAsync(U("/api/v1/users/me/health-profile")));
        Assert.True(IsNullOrMissing(profile, "diabetesType"));
        Assert.Equal("mgPerDl", (await Json(await bob.GetAsync(U("/api/v1/users/me/preferences")))).GetProperty("glucoseUnit").GetString());
        var consents = await Json(await bob.GetAsync(U("/api/v1/users/me/consents/history")));
        Assert.Equal(0, consents.GetArrayLength());
        var dashboard = await Json(await bob.GetAsync(U("/api/v1/dashboard")));
        Assert.True(IsNullOrMissing(dashboard, "latestReading"));
        Assert.Equal(0, dashboard.GetProperty("todayStatistics").GetProperty("readingCount").GetInt32());

        // Alice's own data is intact.
        Assert.Equal("type1", (await Json(await alice.GetAsync(U("/api/v1/users/me/health-profile")))).GetProperty("diabetesType").GetString());
    }

    [Fact]
    public async Task Statistics_are_withheld_until_enough_readings_then_calculated()
    {
        var (client, _) = await SignedInUserAsync();
        using var _c = client;
        var now = DateTimeOffset.UtcNow;
        foreach (var (value, hoursAgo) in new[] { (60m, 10), (100m, 8), (120m, 6), (140m, 4) })
        {
            await CreateReading(client, value, "mgPerDl", now.AddHours(-hoursAgo));
        }

        var few = await Json(await client.GetAsync(U("/api/v1/glucose-readings/statistics")));
        Assert.False(few.GetProperty("sufficientData").GetBoolean());
        Assert.Equal(4, few.GetProperty("readingCount").GetInt32());
        Assert.True(IsNullOrMissing(few, "average"));

        await CreateReading(client, 200m, "mgPerDl", now.AddHours(-2));
        var stats = await Json(await client.GetAsync(U("/api/v1/glucose-readings/statistics")));
        Assert.True(stats.GetProperty("sufficientData").GetBoolean());
        Assert.Equal(124m, stats.GetProperty("average").GetDecimal());
        Assert.Equal(60m, stats.GetProperty("minimum").GetDecimal());
        Assert.Equal(200m, stats.GetProperty("maximum").GetDecimal());
        Assert.Equal(20m, stats.GetProperty("percentBelowRange").GetDecimal());
        Assert.Equal(60m, stats.GetProperty("percentInRange").GetDecimal());
        Assert.Equal(20m, stats.GetProperty("percentAboveRange").GetDecimal());

        var tooLong = $"/api/v1/glucose-readings/statistics?from={Iso(now.AddDays(-120))}&to={Iso(now)}";
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync(U(tooLong))).StatusCode);
    }

    [Fact]
    public async Task Daily_summary_groups_readings_by_the_users_local_day()
    {
        var (client, _) = await SignedInUserAsync();
        using var _c = client;
        Assert.Equal(HttpStatusCode.OK, (await client.PutAsJsonAsync(U("/api/v1/users/me/preferences"), new { glucoseUnit = "mgPerDl", targetLow = 70, targetHigh = 180, timeZone = "Europe/Athens" })).StatusCode);

        // 21:30 and 22:30 UTC on the same UTC day fall on two different days in Athens (UTC+2/+3).
        var day = DateTimeOffset.UtcNow.Date.AddDays(-3);
        var first = new DateTimeOffset(day.AddHours(20).AddMinutes(30), TimeSpan.Zero);
        var second = new DateTimeOffset(day.AddHours(22).AddMinutes(30), TimeSpan.Zero);
        await CreateReading(client, 100m, "mgPerDl", first);
        await CreateReading(client, 200m, "mgPerDl", second);

        var summary = await Json(await client.GetAsync(U($"/api/v1/glucose-readings/daily-summary?from={Iso(first.AddDays(-1))}&to={Iso(second.AddDays(1))}")));
        Assert.Equal("Europe/Athens", summary.GetProperty("timeZone").GetString());
        var days = summary.GetProperty("days");
        Assert.Equal(2, days.GetArrayLength());
        Assert.Equal(1, days[0].GetProperty("inRangeCount").GetInt32());
        Assert.Equal(0, days[1].GetProperty("inRangeCount").GetInt32());
    }

    [Fact]
    public async Task Meals_lifecycle_daily_totals_and_dashboard()
    {
        var (client, _) = await SignedInUserAsync();
        using var _c = client;
        var at = DateTimeOffset.UtcNow.AddMinutes(-20);

        var create = await client.PostAsJsonAsync(U("/api/v1/meals"), new
        {
            eatenAt = at,
            type = "lunch",
            note = "at home",
            items = new object[]
            {
                new { name = "Pasta", amountGrams = 200m, carbohydratesGrams = 60m, proteinGrams = 12m, fatGrams = 3m, energyKcal = 310m },
                new { name = "Apple", amountGrams = (decimal?)null, carbohydratesGrams = 14m, proteinGrams = (decimal?)null, fatGrams = (decimal?)null, energyKcal = (decimal?)null },
            },
        });
        Assert.Equal(HttpStatusCode.Created, create.StatusCode);
        var meal = await Json(create);
        var id = meal.GetProperty("id").GetGuid();
        Assert.Equal(74m, meal.GetProperty("totalCarbohydratesGrams").GetDecimal());
        Assert.Equal(12m, meal.GetProperty("totalProteinGrams").GetDecimal());

        var change = await client.PutAsJsonAsync(U($"/api/v1/meals/{id}"), new { eatenAt = at, type = "lunch", items = new[] { new { name = "Salad", carbohydratesGrams = 8m } } });
        Assert.Equal(HttpStatusCode.OK, change.StatusCode);
        var changed = await Json(change);
        Assert.Equal(1, changed.GetProperty("items").GetArrayLength());
        Assert.True(IsNullOrMissing(changed, "totalProteinGrams"));

        // The owned items were replaced in the database, not only in the response.
        var reloaded = await Json(await client.GetAsync(U($"/api/v1/meals/{id}")));
        Assert.Equal(1, reloaded.GetProperty("items").GetArrayLength());
        Assert.Equal("Salad", reloaded.GetProperty("items")[0].GetProperty("name").GetString());
        Assert.Equal(8m, reloaded.GetProperty("totalCarbohydratesGrams").GetDecimal());

        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(U("/api/v1/meals"), new { eatenAt = at, type = "lunch", items = Array.Empty<object>() })).StatusCode);

        var totals = await Json(await client.GetAsync(U("/api/v1/meals/daily-totals")));
        Assert.Equal(1, totals.GetProperty("mealCount").GetInt32());
        Assert.Equal(8m, totals.GetProperty("carbohydratesGrams").GetDecimal());

        await CreateReading(client, 150m, "mgPerDl", DateTimeOffset.UtcNow.AddMinutes(-1));
        var dashboard = await Json(await client.GetAsync(U("/api/v1/dashboard")));
        Assert.Equal(150m, dashboard.GetProperty("latestReading").GetProperty("displayValue").GetDecimal());
        Assert.Equal(8m, dashboard.GetProperty("todayNutrition").GetProperty("carbohydratesGrams").GetDecimal());
        Assert.False(dashboard.GetProperty("todayStatistics").GetProperty("sufficientData").GetBoolean());

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync(U($"/api/v1/meals/{id}"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(U($"/api/v1/meals/{id}"))).StatusCode);
    }

    [Fact]
    public async Task Deleting_the_account_deletes_all_health_data()
    {
        var (client, email) = await SignedInUserAsync();
        using var _c = client;
        await CreateReading(client, 120m, "mgPerDl", DateTimeOffset.UtcNow.AddMinutes(-10));
        await client.PutAsJsonAsync(U("/api/v1/users/me/preferences"), new { glucoseUnit = "mgPerDl", targetLow = 70, targetHigh = 180, timeZone = "UTC" });
        await client.PostAsJsonAsync(U("/api/v1/users/me/consents"), new { type = "termsOfService", version = "1", granted = true });
        await client.PostAsJsonAsync(U("/api/v1/meals"), new { eatenAt = DateTimeOffset.UtcNow.AddMinutes(-10), type = "snack", items = new[] { new { name = "Toast", carbohydratesGrams = 15m } } });

        await using var scope = _factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<GlucoTrackDbContext>();
        var userId = (await db.Users.SingleAsync(u => u.Email == email)).Id;

        using var delete = new HttpRequestMessage(HttpMethod.Delete, U("/api/v1/users/me")) { Content = JsonContent.Create(new { password = Password }) };
        Assert.Equal(HttpStatusCode.NoContent, (await client.SendAsync(delete)).StatusCode);

        Assert.False(await db.GlucoseReadings.AnyAsync(r => r.UserId == userId));
        Assert.False(await db.HealthProfiles.AnyAsync(p => p.UserId == userId));
        Assert.False(await db.ConsentRecords.AnyAsync(c => c.UserId == userId));
        Assert.False(await db.Meals.AnyAsync(m => m.UserId == userId));
    }

    [Fact]
    public async Task Malformed_or_out_of_range_inputs_are_rejected_with_400_not_500()
    {
        var (client, _) = await SignedInUserAsync();
        using var _c = client;
        var at = DateTimeOffset.UtcNow.AddMinutes(-5);

        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(U("/api/v1/meals"), new { eatenAt = at, type = "lunch", items = new object?[] { null } })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(U("/api/v1/meals"), new { eatenAt = at, type = "lunch", items = new[] { new { name = "Rice", carbohydratesGrams = 12.345m } } })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync(U("/api/v1/meals/daily-totals?date=9999-12-31"))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync(U($"/api/v1/glucose-readings?page={int.MaxValue}"))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync(U($"/api/v1/meals?page={int.MaxValue}&pageSize=100"))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync(U("/api/v1/glucose-readings/statistics?to=0001-01-02T00:00:00Z"))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PutAsJsonAsync(U("/api/v1/users/me/preferences"), new { glucoseUnit = "mmolPerL", targetLow = 4m, targetHigh = decimal.MaxValue, timeZone = "UTC" })).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.DeleteAsync(U($"/api/v1/glucose-readings/{Guid.NewGuid()}"))).StatusCode);
    }

    [Fact]
    public async Task A_reading_dated_slightly_ahead_of_the_server_clock_is_counted()
    {
        var (client, _) = await SignedInUserAsync();
        using var _c = client;

        // Accepted by the domain (client clock skew), so it must also show up in "now"-ending periods.
        await CreateReading(client, 140m, "mgPerDl", DateTimeOffset.UtcNow.AddMinutes(3));

        var stats = await Json(await client.GetAsync(U("/api/v1/glucose-readings/statistics")));
        Assert.Equal(1, stats.GetProperty("readingCount").GetInt32());
        var summary = await Json(await client.GetAsync(U("/api/v1/glucose-readings/daily-summary")));
        Assert.Equal(1, summary.GetProperty("days").GetArrayLength());
        var dashboard = await Json(await client.GetAsync(U("/api/v1/dashboard")));
        Assert.Equal(1, dashboard.GetProperty("last14DaysStatistics").GetProperty("readingCount").GetInt32());
    }

    [Fact]
    public async Task Mmol_preferences_at_the_stated_limits_can_be_saved_and_read_back()
    {
        var (client, _) = await SignedInUserAsync();
        using var _c = client;

        // 300 mg/dL is shown as 16.7 mmol/L; saving the displayed values again must work.
        Assert.Equal(HttpStatusCode.OK, (await client.PutAsJsonAsync(U("/api/v1/users/me/preferences"), new { glucoseUnit = "mgPerDl", targetLow = 160, targetHigh = 300, timeZone = "UTC" })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.PutAsJsonAsync(U("/api/v1/users/me/preferences"), new { glucoseUnit = "mmolPerL", targetLow = 8.9m, targetHigh = 16.7m, timeZone = "UTC" })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.PutAsJsonAsync(U("/api/v1/users/me/preferences"), new { glucoseUnit = "mmolPerL", targetLow = 3.0m, targetHigh = 16.7m, timeZone = "UTC" })).StatusCode);
        var body = await Json(await client.GetAsync(U("/api/v1/users/me/preferences")));
        Assert.Equal(3.0m, body.GetProperty("targetLow").GetDecimal());
        Assert.Equal(16.7m, body.GetProperty("targetHigh").GetDecimal());
        Assert.Equal(HttpStatusCode.UnprocessableEntity, (await client.PutAsJsonAsync(U("/api/v1/users/me/preferences"), new { glucoseUnit = "mmolPerL", targetLow = 3.0m, targetHigh = 16.8m, timeZone = "UTC" })).StatusCode);
    }


    [Fact]
    public async Task Database_aggregated_statistics_match_the_in_memory_formula_exactly()
    {
        var (client, _) = await SignedInUserAsync();
        using var _c = client;
        Assert.Equal(HttpStatusCode.OK, (await client.PutAsJsonAsync(U("/api/v1/users/me/preferences"), new { glucoseUnit = "mmolPerL", targetLow = 3.9m, targetHigh = 10.0m, timeZone = "UTC" })).StatusCode);
        var mmol = new[] { 3.4m, 4.1m, 5.5m, 6.2m, 7.85m, 9.9m, 10.0m, 10.1m, 13.3m, 22.2m };
        var now = DateTimeOffset.UtcNow;
        for (var i = 0; i < mmol.Length; i++)
        {
            await CreateReading(client, mmol[i], "mmolPerL", now.AddMinutes(-30 * (i + 1)));
        }

        var stats = await Json(await client.GetAsync(U("/api/v1/glucose-readings/statistics")));

        var mg = mmol.Select(v => GlucoTrack.Domain.Glucose.GlucoseConcentration.Create(v, GlucoTrack.Domain.Glucose.GlucoseUnit.MmolPerL).ToMgPerDl()).ToArray();
        var profileLow = Math.Round(3.9m * GlucoTrack.Domain.Glucose.GlucoseConcentration.MgPerDlPerMmolPerL, 2, MidpointRounding.AwayFromZero);
        var profileHigh = Math.Round(10.0m * GlucoTrack.Domain.Glucose.GlucoseConcentration.MgPerDlPerMmolPerL, 2, MidpointRounding.AwayFromZero);
        var expected = GlucoTrack.Application.Glucose.GlucoseStatistics.Calculate(mg, now, now, GlucoTrack.Domain.Glucose.GlucoseUnit.MmolPerL, profileLow, profileHigh);

        Assert.True(stats.GetProperty("sufficientData").GetBoolean());
        Assert.Equal(expected.Average, stats.GetProperty("average").GetDecimal());
        Assert.Equal(expected.Minimum, stats.GetProperty("minimum").GetDecimal());
        Assert.Equal(expected.Maximum, stats.GetProperty("maximum").GetDecimal());
        Assert.Equal(expected.StandardDeviation, stats.GetProperty("standardDeviation").GetDecimal());
        Assert.Equal(expected.PercentBelowRange, stats.GetProperty("percentBelowRange").GetDecimal());
        Assert.Equal(expected.PercentInRange, stats.GetProperty("percentInRange").GetDecimal());
        Assert.Equal(expected.PercentAboveRange, stats.GetProperty("percentAboveRange").GetDecimal());
    }

    [GeneratedRegex(@"https://app\.example\.test/\S+")]
    private static partial Regex LinkPattern();
}
