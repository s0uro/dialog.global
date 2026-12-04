using System.Collections.Concurrent;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using GlucoTrack.Application.Identity;

namespace GlucoTrack.API.Identity;

/// <summary>
/// Limits how many account emails that anyone can trigger without signing in (confirmation,
/// password reset, "already registered") are sent to one address per hour. This stops a mailbox
/// from being flooded and protects the provider's daily quota, whatever client address the requests
/// come from. Callers still get the same answer, so the limit reveals nothing about accounts.
/// Addresses are kept only as SHA-256 hashes, in memory (one API instance; resets on restart).
/// </summary>
public sealed class RecipientEmailThrottle(TimeProvider time, IConfiguration configuration)
{
    private static readonly TimeSpan Window = TimeSpan.FromHours(1);
    private const int MaxTrackedRecipients = 100_000;

    private readonly int _maxPerWindow = Math.Max(1, configuration.GetValue("Email:MaxAnonymousEmailsPerRecipientPerHour", 3));
    private readonly ConcurrentDictionary<string, Queue<DateTimeOffset>> _sent = new(StringComparer.Ordinal);

    /// <summary>Emails that an anonymous caller can cause to be sent to any address.</summary>
    public static bool AppliesTo(AccountEmailKind kind) =>
        kind is AccountEmailKind.ConfirmEmail or AccountEmailKind.ResetPassword or AccountEmailKind.AlreadyRegistered
            or AccountEmailKind.GuardianConsent;

    /// <summary>Records a send and returns true, or returns false when the address reached its limit.</summary>
    public bool TryAcquire(string email)
    {
        var now = time.GetUtcNow();
        if (_sent.Count > MaxTrackedRecipients)
        {
            Prune(now);
        }

        var history = _sent.GetOrAdd(Key(email), _ => new Queue<DateTimeOffset>());
        lock (history)
        {
            while (history.Count > 0 && now - history.Peek() >= Window)
            {
                history.Dequeue();
            }

            if (history.Count >= _maxPerWindow)
            {
                return false;
            }

            history.Enqueue(now);
            return true;
        }
    }

    private void Prune(DateTimeOffset now)
    {
        foreach (var (key, history) in _sent)
        {
            lock (history)
            {
                if (history.Count == 0 || now - history.Last() >= Window)
                {
                    _sent.TryRemove(key, out _);
                }
            }
        }
    }

    private static string Key(string email) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(email.Trim().ToUpper(CultureInfo.InvariantCulture))));
}
