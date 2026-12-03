using GlucoTrack.API.Security;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;

namespace GlucoTrack.API.Hosting;

internal static class ApiPipelineExtensions
{
    public static WebApplication UseGlucoTrackPipeline(this WebApplication app)
    {
        app.UseForwardedHeaders();
        app.UseExceptionHandler();
        app.UseStatusCodePages();

        if (!app.Environment.IsDevelopment())
        {
            app.UseHsts();
        }

        if (app.Configuration.GetValue("Api:UseHttpsRedirection", false))
        {
            app.UseHttpsRedirection();
        }

        app.UseMiddleware<SecurityHeadersMiddleware>();

        var openApiEnabled = app.Environment.IsDevelopment() || app.Configuration.GetValue("OpenApi:Enabled", false);
        if (openApiEnabled)
        {
            app.MapOpenApi("/openapi/{documentName}.json").WithDocumentPerVersion();
            app.UseSwaggerUI(ui =>
            {
                ui.SwaggerEndpoint("/openapi/v1.json", "GlucoTrack API v1");
                ui.RoutePrefix = "swagger";
                ui.DocumentTitle = "GlucoTrack API";
            });
        }

        app.UseCors(ApiServiceCollectionExtensions.CorsPolicyName);
        app.UseRateLimiter();

        // Liveness: the process is up. Readiness: dependencies (database) are reachable.
        // Responses contain only the aggregate status so no infrastructure detail is disclosed.
        app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false });
        app.MapHealthChecks("/health/ready", new HealthCheckOptions
        {
            Predicate = check => check.Tags.Contains("ready"),
        });

        app.MapControllers();
        return app;
    }
}
