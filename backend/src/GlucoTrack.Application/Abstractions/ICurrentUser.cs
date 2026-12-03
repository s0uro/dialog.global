namespace GlucoTrack.Application.Abstractions;

/// <summary>
/// The authenticated user making the current request. Implemented in the API layer from the
/// validated authentication principal. Use cases must use this — never an identifier taken from
/// the request body or query string — to decide which records a caller may access.
/// </summary>
public interface ICurrentUser
{
    /// <summary>True when the request carries a valid, authenticated identity.</summary>
    bool IsAuthenticated { get; }

    /// <summary>The authenticated user's identifier.</summary>
    /// <exception cref="UnauthorizedAccessException">The request is not authenticated.</exception>
    Guid UserId { get; }
}
