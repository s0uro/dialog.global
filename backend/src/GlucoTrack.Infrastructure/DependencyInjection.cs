using GlucoTrack.Application.Abstractions;
using GlucoTrack.Application.Identity;
using GlucoTrack.Infrastructure.Auditing;
using GlucoTrack.Infrastructure.Email;
using GlucoTrack.Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace GlucoTrack.Infrastructure;

public static class DependencyInjection
{
    public const string ConnectionStringName = "GlucoTrack";

    /// <summary>Registers persistence, email, auditing, time and other infrastructure services.</summary>
    /// <exception cref="InvalidOperationException">The database connection string is not configured.</exception>
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);

        var connectionString = configuration.GetConnectionString(ConnectionStringName);
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                $"Connection string 'ConnectionStrings:{ConnectionStringName}' is not configured. " +
                "Set it through environment variables, user secrets or a secret store; never commit it.");
        }

        services.AddDbContext<GlucoTrackDbContext>(options => ConfigureDbContext(options, connectionString));
        services.AddSingleton(TimeProvider.System);
        services.AddScoped<IAuditLogger, AuditLogger>();
        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddScoped<IHealthProfileRepository, HealthProfileRepository>();
        services.AddScoped<IConsentRepository, ConsentRepository>();
        services.AddScoped<IGlucoseReadingRepository, GlucoseReadingRepository>();
        services.AddScoped<IMealRepository, MealRepository>();

        services.Configure<EmailOptions>(configuration.GetSection(EmailOptions.SectionName));
        services.AddSingleton<IAccountEmailComposer, AccountEmailComposer>();
        // Provider precedence: Brevo HTTP API, then SMTP, otherwise delivery is disabled (logged).
        if (!string.IsNullOrWhiteSpace(configuration[$"{EmailOptions.SectionName}:Brevo:ApiKey"]))
        {
            services.AddHttpClient<IEmailSender, BrevoApiEmailSender>(client => client.Timeout = TimeSpan.FromSeconds(15));
        }
        else if (!string.IsNullOrWhiteSpace(configuration[$"{EmailOptions.SectionName}:Smtp:Host"]))
        {
            services.AddSingleton<IEmailSender, SmtpEmailSender>();
        }
        else
        {
            services.AddSingleton<IEmailSender, DisabledEmailSender>();
        }

        services.AddHealthChecks()
            .AddDbContextCheck<GlucoTrackDbContext>("database", tags: ["ready"]);

        return services;
    }

    /// <summary>Uses PostgreSQL (through EF Core) as the Identity user store.</summary>
    public static IdentityBuilder AddGlucoTrackIdentityStores(this IdentityBuilder builder) =>
        builder.AddEntityFrameworkStores<GlucoTrackDbContext>();

    internal static void ConfigureDbContext(DbContextOptionsBuilder options, string connectionString) =>
        options
            .UseNpgsql(connectionString, npgsql =>
            {
                npgsql.MigrationsHistoryTable("__ef_migrations_history", "glucotrack");
                npgsql.EnableRetryOnFailure(maxRetryCount: 3);
            })
            .UseSnakeCaseNamingConvention();
}
