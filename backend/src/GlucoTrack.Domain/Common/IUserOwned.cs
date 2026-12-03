namespace GlucoTrack.Domain.Common;

/// <summary>
/// Marks data that belongs to exactly one user. Ownership is always derived on the server
/// from the authenticated principal, never from a client-supplied identifier.
/// </summary>
public interface IUserOwned
{
    Guid UserId { get; }
}
