using GlucoTrack.Infrastructure.Persistence;
using GlucoTrack.IntegrationTests.Infrastructure;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace GlucoTrack.IntegrationTests.Api;

/// <summary>
/// Hosts without a persistent disk keep the Data Protection key ring in PostgreSQL, so session
/// cookies and email links stay valid across restarts and instances.
/// </summary>
[Collection(PostgresTestGroup.Name)]
public sealed class DataProtectionStorageTests(PostgresFixture postgres)
{
    private static readonly Dictionary<string, string?> UseDatabase = new() { ["DataProtection:UseDatabase"] = "true" };

    [Fact]
    public async Task Keys_are_stored_in_the_database_and_shared_between_instances()
    {
        string protectedPayload;
        using (var first = new GlucoTrackApiFactory(postgres.ConnectionString, settings: UseDatabase))
        {
            _ = first.CreateClient();
            var protector = first.Services.GetRequiredService<IDataProtectionProvider>().CreateProtector("test");
            protectedPayload = protector.Protect("payload");

            await using var scope = first.Services.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<GlucoTrackDbContext>();
            Assert.True(await db.DataProtectionKeys.AnyAsync());
        }

        // A fresh instance (as after a restart) reads the same key ring and can unprotect the payload.
        using var second = new GlucoTrackApiFactory(postgres.ConnectionString, settings: UseDatabase);
        _ = second.CreateClient();
        var reader = second.Services.GetRequiredService<IDataProtectionProvider>().CreateProtector("test");
        Assert.Equal("payload", reader.Unprotect(protectedPayload));
    }
}
