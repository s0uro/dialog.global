using GlucoTrack.Domain.Auditing;
using GlucoTrack.Domain.Consents;
using GlucoTrack.Domain.Glucose;
using GlucoTrack.Domain.Nutrition;
using GlucoTrack.Domain.Profiles;
using GlucoTrack.Infrastructure.Identity;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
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
    : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>(options), IDataProtectionKeyContext
{
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    public DbSet<HealthProfile> HealthProfiles => Set<HealthProfile>();

    public DbSet<ConsentRecord> ConsentRecords => Set<ConsentRecord>();

    public DbSet<GlucoseReading> GlucoseReadings => Set<GlucoseReading>();

    public DbSet<Meal> Meals => Set<Meal>();

    /// <summary>
    /// Data Protection key ring (signs session cookies, tokens and email links) for hosts without a
    /// persistent disk. Only used when DataProtection:UseDatabase is enabled.
    /// </summary>
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        ArgumentNullException.ThrowIfNull(builder);
        builder.HasDefaultSchema("glucotrack");
        base.OnModelCreating(builder);
        builder.ApplyConfigurationsFromAssembly(typeof(GlucoTrackDbContext).Assembly);

        // A serialized key is several KB of XML: exempt it from the default string length.
        builder.Entity<DataProtectionKey>().Property(k => k.Xml).HasColumnType("text");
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
