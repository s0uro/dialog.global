namespace GlucoTrack.Application.Abstractions;

/// <summary>Writes security audit events (see <see cref="Auditing.AuditActions"/>).</summary>
public interface IAuditLogger
{
    Task WriteAsync(string action, Guid? userId, CancellationToken cancellationToken = default);
}
