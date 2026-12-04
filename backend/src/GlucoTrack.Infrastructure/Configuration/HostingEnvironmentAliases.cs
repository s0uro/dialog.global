using System.Globalization;
using Microsoft.Extensions.Configuration;

namespace GlucoTrack.Infrastructure.Configuration;

/// <summary>
/// Lets a hosting dashboard use short, conventional variable names, values pasted exactly as the
/// providers show them:
/// <list type="bullet">
/// <item><c>DATABASE_URL</c>: a PostgreSQL URI (<c>postgresql://user:pass@host/db?sslmode=require</c>), as Neon shows it.</item>
/// <item><c>BREVO_API_KEY</c>, <c>BREVO_SENDER_EMAIL</c>, <c>BREVO_SENDER_NAME</c>.</item>
/// <item><c>FRONTEND_ORIGIN</c>: public web address used in email links.</item>
/// </list>
/// An alias overrides defaults from appsettings.json, but an explicit ASP.NET environment variable
/// (e.g. <c>ConnectionStrings__GlucoTrack</c>, <c>Email__FromAddress</c>) always wins over it.
/// </summary>
public static class HostingEnvironmentAliases
{
    public static IConfigurationBuilder AddHostingEnvironmentAliases(
        this IConfigurationBuilder builder,
        IConfiguration current,
        Func<string, string?>? environment = null)
    {
        ArgumentNullException.ThrowIfNull(builder);
        ArgumentNullException.ThrowIfNull(current);
        environment ??= Environment.GetEnvironmentVariable;

        var values = new Dictionary<string, string?>(StringComparer.OrdinalIgnoreCase);
        void Alias(string alias, string key, Func<string, string>? convert = null)
        {
            var value = current[alias];
            // Only an explicit environment variable for the target key blocks the alias; values that
            // merely come from appsettings.json defaults (e.g. a placeholder sender) are replaced.
            var explicitValue = environment(key.Replace(":", "__", StringComparison.Ordinal));
            if (!string.IsNullOrWhiteSpace(value) && string.IsNullOrWhiteSpace(explicitValue))
            {
                values[key] = convert is null ? value.Trim() : convert(value.Trim());
            }
        }

        Alias("DATABASE_URL", $"ConnectionStrings:{DependencyInjection.ConnectionStringName}", PostgresUrl.ToConnectionString);
        Alias("BREVO_API_KEY", "Email:Brevo:ApiKey");
        Alias("BREVO_SENDER_EMAIL", "Email:FromAddress");
        Alias("BREVO_SENDER_NAME", "Email:FromName");
        Alias("FRONTEND_ORIGIN", "App:PublicWebBaseUrl");

        return values.Count == 0 ? builder : builder.AddInMemoryCollection(values);
    }
}

/// <summary>Converts a PostgreSQL URI into an Npgsql connection string (Npgsql does not accept URIs).</summary>
public static class PostgresUrl
{
    /// <exception cref="FormatException">The value is neither a PostgreSQL URI nor a key=value connection string.</exception>
    public static string ToConnectionString(string value)
    {
        ArgumentNullException.ThrowIfNull(value);
        value = value.Trim();
        if (!value.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) &&
            !value.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
        {
            // Already key=value form.
            return value.Contains('=', StringComparison.Ordinal)
                ? value
                : throw new FormatException("DATABASE_URL must be a postgresql:// URI or an Npgsql connection string.");
        }

        if (!Uri.TryCreate(value, UriKind.Absolute, out var uri) || string.IsNullOrEmpty(uri.Host))
        {
            throw new FormatException("DATABASE_URL is not a valid postgresql:// URI.");
        }

        var userInfo = uri.UserInfo.Split(':', 2);
        var user = Uri.UnescapeDataString(userInfo[0]);
        var password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : string.Empty;
        var database = Uri.UnescapeDataString(uri.AbsolutePath.TrimStart('/'));
        var query = ParseQuery(uri.Query);

        var sslMode = query.TryGetValue("sslmode", out var mode) ? mode : "require";
        var parts = new List<string>
        {
            $"Host={uri.Host}",
            $"Port={(uri.IsDefaultPort || uri.Port <= 0 ? 5432 : uri.Port).ToString(CultureInfo.InvariantCulture)}",
            $"Database={Quote(database)}",
            $"Username={Quote(user)}",
            $"Password={Quote(password)}",
            $"SSL Mode={SslMode(sslMode)}",
        };
        return string.Join(';', parts);
    }

    private static string SslMode(string mode) => mode.ToLowerInvariant() switch
    {
        "disable" => "Disable",
        "allow" => "Allow",
        "prefer" => "Prefer",
        "verify-ca" => "VerifyCA",
        "verify-full" => "VerifyFull",
        _ => "Require",
    };

    private static string Quote(string value) => "\"" + value.Replace("\"", "\"\"", StringComparison.Ordinal) + "\"";

    private static Dictionary<string, string> ParseQuery(string query)
    {
        var result = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        foreach (var pair in query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var kv = pair.Split('=', 2);
            result[Uri.UnescapeDataString(kv[0])] = kv.Length > 1 ? Uri.UnescapeDataString(kv[1]) : string.Empty;
        }

        return result;
    }
}
