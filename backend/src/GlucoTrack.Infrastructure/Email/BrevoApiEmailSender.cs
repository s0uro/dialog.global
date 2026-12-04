using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Serialization;
using GlucoTrack.Application.Abstractions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace GlucoTrack.Infrastructure.Email;

/// <summary>
/// Sends transactional email through the Brevo HTTP API (POST /smtp/email). Transient failures
/// (network errors, timeouts, 429 and 5xx) are retried with exponential backoff; other errors fail
/// immediately. Recipients, subjects with personal data and bodies are never logged.
/// </summary>
internal sealed partial class BrevoApiEmailSender(
    HttpClient http,
    IOptions<EmailOptions> options,
    TimeProvider time,
    ILogger<BrevoApiEmailSender> logger) : IEmailSender
{
    public async Task SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(message);
        var settings = options.Value;
        var apiKey = settings.Brevo.ApiKey;
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            throw new InvalidOperationException("Email:Brevo:ApiKey is not configured.");
        }

        var payload = new BrevoEmail(
            new BrevoAddress(settings.FromAddress, settings.FromName),
            [new BrevoAddress(message.To, null)],
            message.Subject,
            message.HtmlBody,
            message.TextBody);

        var attempts = Math.Max(1, settings.Brevo.MaxAttempts);
        for (var attempt = 1; ; attempt++)
        {
            int? status = null;
            try
            {
                using var request = new HttpRequestMessage(HttpMethod.Post, new Uri(settings.Brevo.BaseUrl, "smtp/email"))
                {
                    Content = JsonContent.Create(payload),
                };
                request.Headers.Add("api-key", apiKey);
                request.Headers.Accept.ParseAdd("application/json");

                using var response = await http.SendAsync(request, cancellationToken).ConfigureAwait(false);
                if (response.IsSuccessStatusCode)
                {
                    LogSent(logger, attempt);
                    return;
                }

                status = (int)response.StatusCode;
                if (!IsTransient(response.StatusCode) || attempt >= attempts)
                {
                    // The response body may echo the recipient; only the status code is logged.
                    LogFailed(logger, status.Value, attempt);
                    throw new EmailDeliveryException($"Brevo rejected the email with HTTP {status}.");
                }
            }
            catch (HttpRequestException) when (attempt < attempts)
            {
            }
            catch (TaskCanceledException) when (!cancellationToken.IsCancellationRequested && attempt < attempts)
            {
                // HttpClient timeout.
            }

            LogRetrying(logger, status ?? 0, attempt);
            var delay = settings.Brevo.RetryBaseDelay * Math.Pow(2, attempt - 1);
            await Task.Delay(delay, time, cancellationToken).ConfigureAwait(false);
        }
    }

    private static bool IsTransient(HttpStatusCode status) =>
        status == HttpStatusCode.TooManyRequests || (int)status >= 500;

    [LoggerMessage(Level = LogLevel.Information, Message = "Sent transactional email via Brevo API (attempt {Attempt})")]
    private static partial void LogSent(ILogger logger, int attempt);

    [LoggerMessage(Level = LogLevel.Warning, Message = "Brevo API send failed (HTTP {Status}, attempt {Attempt}); retrying")]
    private static partial void LogRetrying(ILogger logger, int status, int attempt);

    [LoggerMessage(Level = LogLevel.Error, Message = "Brevo API send failed permanently (HTTP {Status}, attempt {Attempt})")]
    private static partial void LogFailed(ILogger logger, int status, int attempt);

    private sealed record BrevoAddress(
        [property: JsonPropertyName("email")] string Email,
        [property: JsonPropertyName("name"), JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Name);

    private sealed record BrevoEmail(
        [property: JsonPropertyName("sender")] BrevoAddress Sender,
        [property: JsonPropertyName("to")] BrevoAddress[] To,
        [property: JsonPropertyName("subject")] string Subject,
        [property: JsonPropertyName("htmlContent")] string HtmlContent,
        [property: JsonPropertyName("textContent")] string TextContent);
}

/// <summary>The email provider refused or could not accept a message after all retries.</summary>
public sealed class EmailDeliveryException : Exception
{
    public EmailDeliveryException()
    {
    }

    public EmailDeliveryException(string message)
        : base(message)
    {
    }

    public EmailDeliveryException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
