namespace GlucoTrack.Application.Abstractions;

/// <summary>A transactional email. Bodies may contain one-time links and must never be logged.</summary>
public sealed record EmailMessage(string To, string Subject, string TextBody, string HtmlBody);

/// <summary>Sends transactional email through the configured provider.</summary>
public interface IEmailSender
{
    Task SendAsync(EmailMessage message, CancellationToken cancellationToken = default);
}
