using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace GlucoTrack.Infrastructure.Persistence;

/// <summary>
/// Used only by <c>dotnet ef</c> tooling. The connection string is read from the environment so
/// that no credentials are stored in source control or migration files.
/// </summary>
internal sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<GlucoTrackDbContext>
{
    public GlucoTrackDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__GlucoTrack")
            ?? "Host=localhost;Port=5432;Database=glucotrack;Username=glucotrack";

        var options = new DbContextOptionsBuilder<GlucoTrackDbContext>();
        DependencyInjection.ConfigureDbContext(options, connectionString);
        return new GlucoTrackDbContext(options.Options);
    }
}
