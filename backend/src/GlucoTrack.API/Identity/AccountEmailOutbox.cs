using System.Threading.Channels;
using GlucoTrack.Application.Abstractions;
using GlucoTrack.Application.Identity;

namespace GlucoTrack.API.Identity;

/// <summary>
/// Account emails are handed to this in-memory queue and sent by <see cref="AccountEmailDeliveryService"/>,
/// so a request takes the same time whether or not an email is sent (no timing hint about which
/// addresses have accounts) and a slow provider never delays the user. Emails still queued when the
/// process stops are lost; the user can request them again.
/// </summary>
public sealed class AccountEmailOutbox
{
    private readonly Channel<(AccountEmailKind Kind, EmailMessage Message)> _channel =
        Channel.CreateBounded<(AccountEmailKind, EmailMessage)>(new BoundedChannelOptions(1000)
        {
            FullMode = BoundedChannelFullMode.DropWrite,
            SingleReader = true,
        });

    public bool TryEnqueue(AccountEmailKind kind, EmailMessage message) => _channel.Writer.TryWrite((kind, message));

    internal ChannelReader<(AccountEmailKind Kind, EmailMessage Message)> Reader => _channel.Reader;
}

public sealed partial class AccountEmailDeliveryService(
    AccountEmailOutbox queue,
    IServiceScopeFactory scopes,
    ILogger<AccountEmailDeliveryService> logger) : BackgroundService
{
    [System.Diagnostics.CodeAnalysis.SuppressMessage("Design", "CA1031:Do not catch general exception types",
        Justification = "One failed email must not stop delivery of the others.")]
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var (kind, message) in queue.Reader.ReadAllAsync(stoppingToken).ConfigureAwait(false))
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                await scope.ServiceProvider.GetRequiredService<IEmailSender>().SendAsync(message, stoppingToken).ConfigureAwait(false);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                return;
            }
            catch (Exception exception)
            {
                LogFailure(logger, exception, kind);
            }
        }
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "Failed to send {Kind} email")]
    private static partial void LogFailure(ILogger logger, Exception exception, AccountEmailKind kind);
}
