using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace GlucoTrack.IntegrationTests.Infrastructure;

/// <summary>Hosts the real API in memory against a real PostgreSQL container.</summary>
public sealed class GlucoTrackApiFactory(string connectionString, string environment = "Development")
    : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment(environment);
        builder.UseSetting("ConnectionStrings:GlucoTrack", connectionString);
        builder.UseSetting("RateLimiting:PermitsPerMinute", "1000");
    }
}
