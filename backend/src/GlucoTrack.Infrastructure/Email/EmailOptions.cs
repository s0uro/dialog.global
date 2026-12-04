namespace GlucoTrack.Infrastructure.Email;

/// <summary>Configuration section "Email". Credentials come from environment/secret store only.</summary>
public sealed class EmailOptions
{
    public const string SectionName = "Email";

    public string FromAddress { get; set; } = "no-reply@glucotrack.local";

    public string FromName { get; set; } = "DIALOG";

    public SmtpOptions Smtp { get; set; } = new();

    /// <summary>Brevo transactional HTTP API. Takes precedence over SMTP when an API key is set.</summary>
    public BrevoOptions Brevo { get; set; } = new();
}

public sealed class BrevoOptions
{
    /// <summary>Brevo API key (server side only). When empty, the Brevo API sender is not used.</summary>
    public string? ApiKey { get; set; }

    public Uri BaseUrl { get; set; } = new("https://api.brevo.com/v3/");

    /// <summary>Attempts per email, including the first (network errors, 429 and 5xx are retried).</summary>
    public int MaxAttempts { get; set; } = 3;

    /// <summary>Delay before the first retry; doubles on every further retry.</summary>
    public TimeSpan RetryBaseDelay { get; set; } = TimeSpan.FromSeconds(1);
}

public sealed class SmtpOptions
{
    /// <summary>When empty, email delivery is disabled and messages are discarded (logged without content).</summary>
    public string? Host { get; set; }

    public int Port { get; set; } = 587;

    /// <summary>Auto (STARTTLS when offered), StartTls, SslOnConnect or None (local test servers only).</summary>
    public string Security { get; set; } = "StartTls";

    public string? Username { get; set; }

    public string? Password { get; set; }
}
