using GlucoTrack.Domain.Auditing;
using GlucoTrack.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace GlucoTrack.Infrastructure.Persistence;

/// <summary>
/// The single PostgreSQL database context for the modular monolith. Each module contributes its
/// entity configurations through <see cref="IEntityTypeConfiguration{TEntity}"/> classes in this
/// assembly. Tables and columns use snake_case naming.
/// </summary>
public sealed class GlucoTrackDbContext(DbContextOptions<GlucoTrackDbContext> options)
    : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>(options)
{
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        ArgumentNullException.ThrowIfNull(builder);
        builder.HasDefaultSchema("glucotrack");
        base.OnModelCreating(builder);
        builder.ApplyConfigurationsFromAssembly(typeof(GlucoTrackDbContext).Assembly);
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        ArgumentNullException.ThrowIfNull(configurationBuilder);

        // Strings without an explicit length get a conservative upper bound rather than unbounded text.
        configurationBuilder.Properties<string>().HaveMaxLength(1024);

        // Measurements use decimal; precision is set per column, this is the safe default.
        configurationBuilder.Properties<decimal>().HavePrecision(12, 4);
    }
}
