using System.Net;
using System.Text.Json;
using GlucoTrack.Application.Abstractions;
using GlucoTrack.Infrastructure.Email;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace GlucoTrack.UnitTests.Infrastructure;

public sealed class BrevoApiEmailSenderTests
{
    private static readonly EmailMessage Message = new("user@example.test", "Subject", "text", "<p>html</p>");

    private sealed class StubHandler(params Func<HttpRequestMessage, HttpResponseMessage>[] responses) : HttpMessageHandler
    {
        public List<(HttpRequestMessage Request, string Body)> Requests { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var body = request.Content is null ? string.Empty : await request.Content.ReadAsStringAsync(cancellationToken);
            Requests.Add((request, body));
            var index = Math.Min(Requests.Count - 1, responses.Length - 1);
            return responses[index](request);
        }
    }

    private static BrevoApiEmailSender Sender(StubHandler handler, int maxAttempts = 3) =>
        new(
            new HttpClient(handler),
            Options.Create(new EmailOptions
            {
                FromAddress = "no-reply@dialog.test",
                FromName = "DIALOG",
                Brevo = new BrevoOptions
                {
                    ApiKey = "test-key",
                    MaxAttempts = maxAttempts,
                    RetryBaseDelay = TimeSpan.FromMilliseconds(1),
                },
            }),
            TimeProvider.System,
            NullLogger<BrevoApiEmailSender>.Instance);

    [Fact]
    public async Task Posts_the_message_with_the_api_key_header()
    {
        var handler = new StubHandler(_ => new HttpResponseMessage(HttpStatusCode.Created));

        await Sender(handler).SendAsync(Message);

        var (request, body) = Assert.Single(handler.Requests);
        Assert.Equal(HttpMethod.Post, request.Method);
        Assert.Equal("https://api.brevo.com/v3/smtp/email", request.RequestUri!.ToString());
        Assert.Equal("test-key", Assert.Single(request.Headers.GetValues("api-key")));
        using var json = JsonDocument.Parse(body);
        var root = json.RootElement;
        Assert.Equal("no-reply@dialog.test", root.GetProperty("sender").GetProperty("email").GetString());
        Assert.Equal("DIALOG", root.GetProperty("sender").GetProperty("name").GetString());
        Assert.Equal("user@example.test", root.GetProperty("to")[0].GetProperty("email").GetString());
        Assert.False(root.GetProperty("to")[0].TryGetProperty("name", out _));
        Assert.Equal("Subject", root.GetProperty("subject").GetString());
        Assert.Equal("<p>html</p>", root.GetProperty("htmlContent").GetString());
        Assert.Equal("text", root.GetProperty("textContent").GetString());
    }

    [Theory]
    [InlineData(HttpStatusCode.TooManyRequests)]
    [InlineData(HttpStatusCode.BadGateway)]
    public async Task Retries_transient_failures_then_succeeds(HttpStatusCode transient)
    {
        var handler = new StubHandler(
            _ => new HttpResponseMessage(transient),
            _ => new HttpResponseMessage(HttpStatusCode.Created));

        await Sender(handler).SendAsync(Message);

        Assert.Equal(2, handler.Requests.Count);
    }

    [Fact]
    public async Task Retries_network_errors()
    {
        var calls = 0;
        var handler = new StubHandler(_ => ++calls == 1
            ? throw new HttpRequestException("connection reset")
            : new HttpResponseMessage(HttpStatusCode.Created));

        await Sender(handler).SendAsync(Message);

        Assert.Equal(2, calls);
    }

    [Fact]
    public async Task Gives_up_after_the_configured_attempts()
    {
        var handler = new StubHandler(_ => new HttpResponseMessage(HttpStatusCode.ServiceUnavailable));

        await Assert.ThrowsAsync<EmailDeliveryException>(() => Sender(handler, maxAttempts: 3).SendAsync(Message));

        Assert.Equal(3, handler.Requests.Count);
    }

    [Theory]
    [InlineData(HttpStatusCode.BadRequest)]
    [InlineData(HttpStatusCode.Unauthorized)]
    public async Task Does_not_retry_permanent_errors(HttpStatusCode permanent)
    {
        var handler = new StubHandler(_ => new HttpResponseMessage(permanent));

        await Assert.ThrowsAsync<EmailDeliveryException>(() => Sender(handler).SendAsync(Message));

        Assert.Single(handler.Requests);
    }
}
