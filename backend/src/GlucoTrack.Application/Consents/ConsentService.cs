using GlucoTrack.Application.Abstractions;
using GlucoTrack.Application.Auditing;
using GlucoTrack.Domain.Consents;

namespace GlucoTrack.Application.Consents;

/// <summary>Records consent decisions (append-only) and reports the current state of each.</summary>
public sealed class ConsentService(
    ICurrentUser currentUser,
    IConsentRepository consents,
    IUnitOfWork unitOfWork,
    IAuditLogger audit,
    TimeProvider time)
{
    /// <summary>The latest decision per consent type; types never decided are omitted.</summary>
    public async Task<IReadOnlyList<ConsentResponse>> GetCurrentAsync(CancellationToken cancellationToken)
    {
        var all = await consents.ListAsync(currentUser.UserId, cancellationToken).ConfigureAwait(false);
        return [.. all.GroupBy(c => c.Type)
            .Select(g => g.OrderByDescending(c => c.RecordedAtUtc).ThenByDescending(c => c.Id).First())
            .OrderBy(c => c.Type)
            .Select(ToResponse)];
    }

    public async Task<IReadOnlyList<ConsentResponse>> GetHistoryAsync(CancellationToken cancellationToken)
    {
        var all = await consents.ListAsync(currentUser.UserId, cancellationToken).ConfigureAwait(false);
        return [.. all.Select(ToResponse)];
    }

    public async Task<ConsentResponse> RecordAsync(RecordConsentRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var userId = currentUser.UserId;
        var record = ConsentRecord.Record(userId, request.Type, request.Version, request.Granted, time.GetUtcNow());
        consents.Add(record);
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        await audit.WriteAsync(request.Granted ? AuditActions.ConsentGranted : AuditActions.ConsentWithdrawn, userId, cancellationToken)
            .ConfigureAwait(false);
        return ToResponse(record);
    }

    private static ConsentResponse ToResponse(ConsentRecord c) => new(c.Type, c.Granted, c.Version, c.RecordedAtUtc);
}
