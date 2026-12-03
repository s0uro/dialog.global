using GlucoTrack.API.Hosting;
using GlucoTrack.Application;
using GlucoTrack.Infrastructure;
using GlucoTrack.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.ConfigureKestrel(kestrel =>
{
    kestrel.AddServerHeader = false;
    // Default request body limit for the JSON API. Endpoints that accept uploads (e.g. food
    // images) must opt into a larger limit explicitly.
    kestrel.Limits.MaxRequestBodySize = builder.Configuration.GetValue("Api:MaxRequestBodyBytes", 1_048_576L);
});

builder.Services
    .AddApplication()
    .AddInfrastructure(builder.Configuration)
    .AddGlucoTrackApi(builder.Configuration, builder.Environment);

var app = builder.Build();

// `dotnet GlucoTrack.API.dll migrate` applies EF Core migrations and exits. Run it as a separate
// deployment step with the schema-owner connection string; the API itself runs with a role that
// cannot change the schema.
if (args.Contains("migrate", StringComparer.OrdinalIgnoreCase))
{
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<GlucoTrackDbContext>().Database.MigrateAsync().ConfigureAwait(false);
    return;
}

app.UseGlucoTrackPipeline();

await app.RunAsync().ConfigureAwait(false);

/// <summary>Entry point; public so integration tests can host the API with WebApplicationFactory.</summary>
public partial class Program;
