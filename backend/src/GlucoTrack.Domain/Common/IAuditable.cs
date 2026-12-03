namespace GlucoTrack.Domain.Common;

/// <summary>
/// Entities that record creation and modification times. All timestamps are UTC.
/// </summary>
public interface IAuditable
{
    DateTimeOffset CreatedAtUtc { get; }

    DateTimeOffset? UpdatedAtUtc { get; }
}
