using GlucoTrack.API.Hosting;
using GlucoTrack.Application;
using GlucoTrack.Infrastructure;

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

app.UseGlucoTrackPipeline();

await app.RunAsync().ConfigureAwait(false);

/// <summary>Entry point; public so integration tests can host the API with WebApplicationFactory.</summary>
public partial class Program;
