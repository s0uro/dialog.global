using GlucoTrack.Application.Abstractions;
using GlucoTrack.Domain.Auditing;
using GlucoTrack.Infrastructure.Persistence;

namespace GlucoTrack.Infrastructure.Auditing;

internal sealed class AuditLogger(GlucoTrackDbContext db, TimeProvider time) : IAuditLogger
{
    public async Task WriteAsync(string action, Guid? userId, CancellationToken cancellationToken = default)
    {
        db.AuditLogs.Add(new AuditLog(action, userId, time.GetUtcNow()));
        await db.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
    }
}
