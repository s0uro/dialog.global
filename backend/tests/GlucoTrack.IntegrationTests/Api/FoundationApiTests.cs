using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using GlucoTrack.IntegrationTests.Infrastructure;

namespace GlucoTrack.IntegrationTests.Api;

[Collection(PostgresTestGroup.Name)]
public sealed class FoundationApiTests(PostgresFixture postgres) : IDisposable
{
    private readonly GlucoTrackApiFactory _factory = new(postgres.ConnectionString);

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Readiness_reports_healthy_when_database_is_reachable()
    {
        using var client = _factory.CreateClient();

        var response = await client.GetAsync(new Uri("/health/ready", UriKind.Relative));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Healthy", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Readiness_reports_unhealthy_when_database_is_unreachable()
    {
        using var factory = new GlucoTrackApiFactory(
            "Host=127.0.0.1;Port=1;Database=none;Username=none;Password=none;Timeout=2");
        using var client = factory.CreateClient();

        var response = await client.GetAsync(new Uri("/health/ready", UriKind.Relative));

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal("Unhealthy", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Liveness_does_not_depend_on_the_database()
    {
        using var factory = new GlucoTrackApiFactory("Host=127.0.0.1;Port=1;Database=none;Username=none;Password=none");
        using var client = factory.CreateClient();

        var response = await client.GetAsync(new Uri("/health/live", UriKind.Relative));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task System_info_is_served_under_versioned_route()
    {
        using var client = _factory.CreateClient();

        var response = await client.GetAsync(new Uri("/api/v1/system/info", UriKind.Relative));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(response.Headers.Contains("api-supported-versions"));
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("GlucoTrack API", body.GetProperty("service").GetString());
        Assert.Equal("1.0", body.GetProperty("apiVersion").GetString());
        Assert.Equal(["en", "el"], body.GetProperty("supportedLanguages").EnumerateArray().Select(e => e.GetString()));
        var serverTime = body.GetProperty("serverTimeUtc").GetDateTimeOffset();
        Assert.Equal(TimeSpan.Zero, serverTime.Offset);
    }

    [Fact]
    public async Task Unsupported_api_version_in_path_returns_not_found_problem_details()
    {
        // With URL-segment versioning the version is part of the resource path, so an
        // unsupported version is a resource that does not exist.
        using var client = _factory.CreateClient();

        var response = await client.GetAsync(new Uri("/api/v99/system/info", UriKind.Relative));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Unknown_route_returns_problem_details()
    {
        using var client = _factory.CreateClient();

        var response = await client.GetAsync(new Uri("/api/v1/does-not-exist", UriKind.Relative));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Responses_carry_security_headers_and_are_not_cached()
    {
        using var client = _factory.CreateClient();

        var response = await client.GetAsync(new Uri("/api/v1/system/info", UriKind.Relative));

        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", response.Headers.GetValues("X-Frame-Options").Single());
        Assert.Equal("no-referrer", response.Headers.GetValues("Referrer-Policy").Single());
        Assert.Contains("default-src 'none'", response.Headers.GetValues("Content-Security-Policy").Single(), StringComparison.Ordinal);
        Assert.True(response.Headers.CacheControl?.NoStore);
        Assert.False(response.Headers.Contains("Server"));
    }

    [Fact]
    public async Task OpenApi_document_is_available_in_development_and_describes_v1()
    {
        using var client = _factory.CreateClient();

        var document = await client.GetFromJsonAsync<JsonElement>(new Uri("/openapi/v1.json", UriKind.Relative));

        Assert.Equal("GlucoTrack API", document.GetProperty("info").GetProperty("title").GetString());
        Assert.True(document.GetProperty("paths").TryGetProperty("/api/v1/system/info", out _));
    }

    [Fact]
    public async Task OpenApi_and_swagger_are_disabled_in_production_by_default()
    {
        using var factory = new GlucoTrackApiFactory(postgres.ConnectionString, environment: "Production");
        using var client = factory.CreateClient();

        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(new Uri("/openapi/v1.json", UriKind.Relative))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(new Uri("/swagger/index.html", UriKind.Relative))).StatusCode);
    }

    [Fact]
    public async Task Rate_limit_returns_429_problem_details_when_exceeded()
    {
        using var factory = new GlucoTrackApiFactory(postgres.ConnectionString);
        using var limited = factory.WithWebHostBuilder(builder => builder.UseSetting("RateLimiting:PermitsPerMinute", "3"));
        using var client = limited.CreateClient();

        HttpResponseMessage? last = null;
        for (var i = 0; i < 4; i++)
        {
            last = await client.GetAsync(new Uri("/api/v1/system/info", UriKind.Relative));
        }

        Assert.Equal(HttpStatusCode.TooManyRequests, last!.StatusCode);
        Assert.Equal("application/problem+json", last.Content.Headers.ContentType?.MediaType);
    }
}
