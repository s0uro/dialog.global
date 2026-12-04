using System.Collections.Concurrent;
using GlucoTrack.Application.Abstractions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace GlucoTrack.IntegrationTests.Infrastructure;

/// <summary>Hosts the real API in memory against a real PostgreSQL container.</summary>
public sealed class GlucoTrackApiFactory(
    string connectionString,
    string environment = "Development",
    IReadOnlyDictionary<string, string?>? settings = null)
    : WebApplicationFactory<Program>
{
    public CapturingEmailSender Emails { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment(environment);
        builder.UseSetting("ConnectionStrings:GlucoTrack", connectionString);
        builder.UseSetting("RateLimiting:PermitsPerMinute", "1000");
        builder.UseSetting("RateLimiting:AuthPermitsPerMinute", "1000");
        builder.UseSetting("App:PublicWebBaseUrl", "https://app.example.test");
        // Deterministic tests: send in the request. Background delivery has its own test.
        builder.UseSetting("Email:SendInline", "true");
        foreach (var (key, value) in settings ?? new Dictionary<string, string?>())
        {
            builder.UseSetting(key, value);
        }

        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IEmailSender>();
            services.AddSingleton<IEmailSender>(Emails);
        });
    }
}

/// <summary>Records outgoing email instead of sending it.</summary>
public sealed class CapturingEmailSender : IEmailSender
{
    private readonly ConcurrentQueue<EmailMessage> _messages = new();

    public IReadOnlyList<EmailMessage> Messages => [.. _messages];

    public Task SendAsync(EmailMessage message, CancellationToken cancellationToken)
    {
        _messages.Enqueue(message);
        return Task.CompletedTask;
    }

    public IReadOnlyList<EmailMessage> To(string recipient) =>
        [.. _messages.Where(m => string.Equals(m.To, recipient, StringComparison.OrdinalIgnoreCase))];
}
