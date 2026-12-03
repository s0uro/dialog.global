using System.Security.Claims;
using GlucoTrack.Application.Abstractions;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using GlucoTrack.IntegrationTests.Infrastructure;

namespace GlucoTrack.IntegrationTests.Api;

[Collection(PostgresTestGroup.Name)]
public sealed class CurrentUserTests(PostgresFixture postgres) : IDisposable
{
    private readonly GlucoTrackApiFactory _factory = new(postgres.ConnectionString);

    public void Dispose() => _factory.Dispose();

    private static ICurrentUser Resolve(ClaimsPrincipal principal, IServiceScope scope)
    {
        var accessor = scope.ServiceProvider.GetRequiredService<IHttpContextAccessor>();
        accessor.HttpContext = new DefaultHttpContext { User = principal, RequestServices = scope.ServiceProvider };
        return scope.ServiceProvider.GetRequiredService<ICurrentUser>();
    }

    [Fact]
    public void Anonymous_request_is_not_authenticated_and_has_no_user_id()
    {
        using var scope = _factory.Services.CreateScope();
        var user = Resolve(new ClaimsPrincipal(new ClaimsIdentity()), scope);

        Assert.False(user.IsAuthenticated);
        Assert.Throws<UnauthorizedAccessException>(() => user.UserId);
    }

    [Fact]
    public void Authenticated_principal_with_guid_subject_resolves_user_id()
    {
        var id = Guid.CreateVersion7();
        using var scope = _factory.Services.CreateScope();
        var user = Resolve(new ClaimsPrincipal(new ClaimsIdentity([new Claim("sub", id.ToString())], "test")), scope);

        Assert.True(user.IsAuthenticated);
        Assert.Equal(id, user.UserId);
    }

    [Fact]
    public void Authenticated_principal_with_malformed_subject_is_rejected()
    {
        using var scope = _factory.Services.CreateScope();
        var user = Resolve(new ClaimsPrincipal(new ClaimsIdentity([new Claim("sub", "not-a-guid")], "test")), scope);

        Assert.False(user.IsAuthenticated);
    }
}
