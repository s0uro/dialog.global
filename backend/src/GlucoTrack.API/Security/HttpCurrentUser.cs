using System.Security.Claims;
using GlucoTrack.Application.Abstractions;

namespace GlucoTrack.API.Security;

/// <summary>
/// Resolves the current user from the validated authentication principal only.
/// </summary>
internal sealed class HttpCurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    public bool IsAuthenticated => TryGetUserId(out _);

    public Guid UserId => TryGetUserId(out var id)
        ? id
        : throw new UnauthorizedAccessException("The request is not authenticated.");

    private bool TryGetUserId(out Guid userId)
    {
        userId = Guid.Empty;
        var principal = accessor.HttpContext?.User;
        if (principal?.Identity?.IsAuthenticated != true)
        {
            return false;
        }

        var value = principal.FindFirstValue(ClaimTypes.NameIdentifier) ?? principal.FindFirstValue("sub");
        return Guid.TryParse(value, out userId) && userId != Guid.Empty;
    }
}
