using GlucoTrack.Infrastructure.Configuration;
using Microsoft.Extensions.Configuration;

namespace GlucoTrack.UnitTests.Infrastructure;

public sealed class HostingEnvironmentAliasesTests
{
    [Fact]
    public void Converts_a_neon_style_uri()
    {
        var result = PostgresUrl.ToConnectionString(
            "postgresql://neondb_owner:p%40ss%3Bword@ep-flat-art-1.c-10.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require");

        Assert.Equal(
            "Host=ep-flat-art-1.c-10.eu-central-1.aws.neon.tech;Port=5432;Database=\"neondb\";Username=\"neondb_owner\";Password=\"p@ss;word\";SSL Mode=Require",
            result);
        // Npgsql must parse it back to the same values.
        var parsed = new Npgsql.NpgsqlConnectionStringBuilder(result);
        Assert.Equal("p@ss;word", parsed.Password);
        Assert.Equal("neondb", parsed.Database);
    }

    [Fact]
    public void Keeps_an_explicit_port_and_ssl_mode()
    {
        var parsed = new Npgsql.NpgsqlConnectionStringBuilder(
            PostgresUrl.ToConnectionString("postgres://u:p@db.internal:6543/app?sslmode=disable"));

        Assert.Equal(6543, parsed.Port);
        Assert.Equal(Npgsql.SslMode.Disable, parsed.SslMode);
    }

    [Fact]
    public void Passes_key_value_connection_strings_through_and_rejects_garbage()
    {
        Assert.Equal("Host=x;Database=y", PostgresUrl.ToConnectionString("Host=x;Database=y"));
        Assert.Throws<FormatException>(() => PostgresUrl.ToConnectionString("not a connection string"));
    }

    [Fact]
    public void Maps_aliases_but_never_overrides_explicit_settings()
    {
        var current = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["DATABASE_URL"] = "postgresql://u:p@h/db",
            ["BREVO_API_KEY"] = " key ",
            ["BREVO_SENDER_EMAIL"] = "no-reply@example.test",
            ["Email:FromName"] = "Explicit",
            ["BREVO_SENDER_NAME"] = "Alias",
        }).Build();

        var config = new ConfigurationBuilder().AddConfiguration(current).AddHostingEnvironmentAliases(current).Build();

        Assert.StartsWith("Host=h;", config.GetConnectionString("GlucoTrack"), StringComparison.Ordinal);
        Assert.Equal("key", config["Email:Brevo:ApiKey"]);
        Assert.Equal("no-reply@example.test", config["Email:FromAddress"]);
        Assert.Equal("Explicit", config["Email:FromName"]);
    }
}
