using GlucoTrack.Domain.Common;

namespace GlucoTrack.Domain.Consents;

/// <summary>
/// One consent decision. Records are append-only: a withdrawal is a new record, so the full
/// history of what was agreed to, in which document version and when, is preserved.
/// </summary>
public sealed class ConsentRecord : Entity, IUserOwned
{
    public const int MaximumVersionLength = 32;

    private ConsentRecord(Guid userId, ConsentType type, string version, bool granted, DateTimeOffset recordedAtUtc)
    {
        UserId = userId;
        Type = type;
        Version = version;
        Granted = granted;
        RecordedAtUtc = recordedAtUtc;
    }

    // EF Core
    private ConsentRecord()
    {
        Version = string.Empty;
    }

    public Guid UserId { get; private set; }

    public ConsentType Type { get; private set; }

    /// <summary>Version of the document or wording the decision refers to (e.g. 2026-12-01).</summary>
    public string Version { get; private set; }

    public bool Granted { get; private set; }

    public DateTimeOffset RecordedAtUtc { get; private set; }

    /// <exception cref="DomainException">The type or version is invalid.</exception>
    public static ConsentRecord Record(Guid userId, ConsentType type, string version, bool granted, DateTimeOffset nowUtc)
    {
        if (userId == Guid.Empty)
        {
            throw new ArgumentException("A user identifier is required.", nameof(userId));
        }

        if (!Enum.IsDefined(type))
        {
            throw new DomainException("consent.type_invalid", "The consent type is not supported.");
        }

        if (string.IsNullOrWhiteSpace(version) || version.Length > MaximumVersionLength)
        {
            throw new DomainException("consent.version_invalid", "The consent version is not valid.");
        }

        return new ConsentRecord(userId, type, version.Trim(), granted, nowUtc);
    }
}
