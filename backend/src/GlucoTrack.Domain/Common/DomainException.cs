namespace GlucoTrack.Domain.Common;

/// <summary>
/// Raised when a domain invariant would be violated.
/// </summary>
public sealed class DomainException : Exception
{
    public DomainException(string code, string message)
        : base(message)
    {
        Code = code;
    }

    public DomainException()
        : this("domain.error", "A domain rule was violated.")
    {
    }

    public DomainException(string message)
        : this("domain.error", message)
    {
    }

    public DomainException(string message, Exception innerException)
        : base(message, innerException)
    {
        Code = "domain.error";
    }

    /// <summary>A stable, machine-readable error code (also used as a translation key by clients).</summary>
    public string Code { get; } = "domain.error";
}
