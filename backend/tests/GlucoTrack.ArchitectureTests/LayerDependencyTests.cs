using System.Reflection;

namespace GlucoTrack.ArchitectureTests;

/// <summary>
/// Enforces the Clean Architecture dependency rule: dependencies point inwards only.
/// API/Worker → Infrastructure → Application → Domain.
/// </summary>
public sealed class LayerDependencyTests
{
    private static readonly Assembly Domain = typeof(GlucoTrack.Domain.Common.Entity).Assembly;
    private static readonly Assembly Application = typeof(GlucoTrack.Application.DependencyInjection).Assembly;
    private static readonly Assembly Infrastructure = typeof(GlucoTrack.Infrastructure.DependencyInjection).Assembly;
    private static readonly Assembly Api = typeof(GlucoTrack.API.Controllers.V1.SystemController).Assembly;

    private static string[] ReferencedNames(Assembly assembly) =>
        [.. assembly.GetReferencedAssemblies().Select(reference => reference.Name ?? string.Empty)];

    [Fact]
    public void Domain_depends_on_no_other_layer_and_no_frameworks()
    {
        var references = ReferencedNames(Domain);

        Assert.DoesNotContain(references, name => name.StartsWith("GlucoTrack.", StringComparison.Ordinal));
        Assert.DoesNotContain(references, name => name.StartsWith("Microsoft.EntityFrameworkCore", StringComparison.Ordinal));
        Assert.DoesNotContain(references, name => name.StartsWith("Microsoft.AspNetCore", StringComparison.Ordinal));
        Assert.DoesNotContain(references, name => name.StartsWith("Npgsql", StringComparison.Ordinal));
    }

    [Fact]
    public void Application_does_not_depend_on_infrastructure_or_api()
    {
        var references = ReferencedNames(Application);

        Assert.DoesNotContain("GlucoTrack.Infrastructure", references);
        Assert.DoesNotContain("GlucoTrack.API", references);
        Assert.DoesNotContain("GlucoTrack.Worker", references);
        Assert.DoesNotContain(references, name => name.StartsWith("Microsoft.EntityFrameworkCore", StringComparison.Ordinal));
        Assert.DoesNotContain(references, name => name.StartsWith("Npgsql", StringComparison.Ordinal));
        Assert.DoesNotContain(references, name => name.StartsWith("Microsoft.AspNetCore", StringComparison.Ordinal));
    }

    [Fact]
    public void Infrastructure_does_not_depend_on_hosts()
    {
        var references = ReferencedNames(Infrastructure);

        Assert.DoesNotContain("GlucoTrack.API", references);
        Assert.DoesNotContain("GlucoTrack.Worker", references);
    }

    [Fact]
    public void Worker_does_not_require_the_aspnetcore_shared_framework()
    {
        // The Worker runs on the plain .NET runtime image; if anything it loads pulled in the
        // ASP.NET Core shared framework it would crash at startup. (Identity's EF Core stores are
        // ordinary NuGet packages and do not need the shared framework.)
        var worker = typeof(GlucoTrack.Worker.WorkerAssemblyMarker).Assembly;
        var runtimeConfig = Path.Combine(AppContext.BaseDirectory, "GlucoTrack.Worker.runtimeconfig.json");
        Assert.True(File.Exists(runtimeConfig), $"Missing {runtimeConfig}");

        var json = File.ReadAllText(runtimeConfig);
        Assert.Contains("Microsoft.NETCore.App", json, StringComparison.Ordinal);
        Assert.DoesNotContain("Microsoft.AspNetCore.App", json, StringComparison.Ordinal);
        Assert.DoesNotContain(ReferencedNames(worker), name => name.StartsWith("Microsoft.AspNetCore.Mvc", StringComparison.Ordinal));
    }

    [Fact]
    public void Controllers_live_only_in_the_api_layer()
    {
        static bool IsController(Type type) =>
            type.Name.EndsWith("Controller", StringComparison.Ordinal) && type is { IsClass: true, IsAbstract: false };

        Assert.DoesNotContain(Domain.GetTypes(), IsController);
        Assert.DoesNotContain(Application.GetTypes(), IsController);
        Assert.DoesNotContain(Infrastructure.GetTypes(), IsController);
        Assert.Contains(Api.GetTypes(), IsController);
    }

    [Fact]
    public void Api_controllers_do_not_use_the_database_context_directly()
    {
        var dbContextType = typeof(GlucoTrack.Infrastructure.Persistence.GlucoTrackDbContext);
        var controllers = Api.GetTypes().Where(type => type.Name.EndsWith("Controller", StringComparison.Ordinal));

        foreach (var controller in controllers)
        {
            var dependencies = controller.GetConstructors()
                .SelectMany(constructor => constructor.GetParameters())
                .Select(parameter => parameter.ParameterType);
            Assert.DoesNotContain(dbContextType, dependencies);
        }
    }
}
