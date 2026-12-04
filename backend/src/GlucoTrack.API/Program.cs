using GlucoTrack.API.Hosting;
using GlucoTrack.Application;
using GlucoTrack.Infrastructure;
using GlucoTrack.Infrastructure.Configuration;
using GlucoTrack.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Short hosting variables (DATABASE_URL, BREVO_API_KEY, ...) pasted as providers show them.
builder.Configuration.AddHostingEnvironmentAliases(builder.Configuration);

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

// Single-instance hosts without a separate deploy step (e.g. a free Render service) can apply
// migrations at startup instead. The connection then needs schema-change rights, so this is only
// for demo deployments with synthetic data; see docs/deployment/DEPLOYMENT_GUIDE.md.
if (app.Configuration.GetValue("Database:MigrateOnStartup", false))
{
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<GlucoTrackDbContext>().Database.MigrateAsync().ConfigureAwait(false);
}

if (!app.Environment.IsDevelopment()
    && app.Configuration.GetValue("DataProtection:UseDatabase", false)
    && string.IsNullOrWhiteSpace(app.Configuration[GlucoTrack.Infrastructure.Identity.DataProtectionKeyEncryption.CertificateKey]))
{
    LoggerMessage.Define(LogLevel.Warning, new EventId(1001, "UnencryptedKeyRing"),
        "Data Protection keys are stored in the database without encryption. Set DataProtection__KeyEncryptionCertificate before storing real data.")(app.Logger, null);
}

app.UseGlucoTrackPipeline();

await app.RunAsync().ConfigureAwait(false);

/// <summary>Entry point; public so integration tests can host the API with WebApplicationFactory.</summary>
public partial class Program;
