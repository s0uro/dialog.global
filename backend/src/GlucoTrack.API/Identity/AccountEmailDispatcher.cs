using System.Diagnostics.CodeAnalysis;
using GlucoTrack.Application.Abstractions;
using GlucoTrack.Application.Identity;

namespace GlucoTrack.API.Identity;

/// <summary>
/// Sends account emails without letting a delivery failure fail the request or reveal whether an
/// account exists. Failures are logged by kind only (never recipient or body).
/// </summary>
public sealed partial class AccountEmailDispatcher(
    IAccountEmailComposer composer,
    IEmailSender sender,
    RecipientEmailThrottle throttle,
    AccountEmailOutbox queue,
    IConfiguration configuration,
    ILogger<AccountEmailDispatcher> logger)
{
    [SuppressMessage("Design", "CA1031:Do not catch general exception types",
        Justification = "Email delivery failures must not fail the request; the action itself already succeeded.")]
    public async Task TrySendAsync(AccountEmailKind kind, string? email, string language, Uri? link, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(email))
        {
            return;
        }

        if (RecipientEmailThrottle.AppliesTo(kind) && !throttle.TryAcquire(email))
        {
            LogEmailThrottled(logger, kind);
            return;
        }

        var message = composer.Compose(kind, email, language, link);
        if (!configuration.GetValue("Email:SendInline", false))
        {
            if (!queue.TryEnqueue(kind, message))
            {
                LogQueueFull(logger, kind);
            }

            return;
        }

        try
        {
            await sender.SendAsync(message, cancellationToken).ConfigureAwait(false);
        }
        catch (Exception exception) when (exception is not OperationCanceledException || !cancellationToken.IsCancellationRequested)
        {
            LogEmailFailure(logger, exception, kind);
        }
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "Dropped {Kind} email: delivery queue full")]
    private static partial void LogQueueFull(ILogger logger, AccountEmailKind kind);

    [LoggerMessage(Level = LogLevel.Warning, Message = "Skipped {Kind} email: per-recipient hourly limit reached")]
    private static partial void LogEmailThrottled(ILogger logger, AccountEmailKind kind);

    [LoggerMessage(Level = LogLevel.Error, Message = "Failed to send {Kind} email")]
    private static partial void LogEmailFailure(ILogger logger, Exception exception, AccountEmailKind kind);
}
