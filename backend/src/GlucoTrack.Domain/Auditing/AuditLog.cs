using GlucoTrack.Domain.Common;

namespace GlucoTrack.Domain.Auditing;

/// <summary>
/// A security-relevant event. Audit entries never contain health values, free text entered by
/// the user, credentials, tokens or IP addresses. <see cref="UserId"/> is kept without a foreign
/// key so the trail survives account deletion for the documented retention period.
/// </summary>
public sealed class AuditLog : Entity
{
    private AuditLog()
    {
        Action = string.Empty;
    }

    public AuditLog(string action, Guid? userId, DateTimeOffset occurredAtUtc)
    {
        if (string.IsNullOrWhiteSpace(action))
        {
            throw new ArgumentException("An audit action is required.", nameof(action));
        }

        Action = action;
        UserId = userId;
        OccurredAtUtc = occurredAtUtc.ToUniversalTime();
    }

    public string Action { get; private set; }

    public Guid? UserId { get; private set; }

    public DateTimeOffset OccurredAtUtc { get; private set; }
}
