namespace GlucoTrack.Infrastructure.Email;

/// <summary>Configuration section "Email". Credentials come from environment/secret store only.</summary>
public sealed class EmailOptions
{
    public const string SectionName = "Email";

    public string FromAddress { get; set; } = "no-reply@glucotrack.local";

    public string FromName { get; set; } = "GlucoTrack";

    public SmtpOptions Smtp { get; set; } = new();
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
