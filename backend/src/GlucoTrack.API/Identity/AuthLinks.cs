using System.Text;
using Microsoft.AspNetCore.WebUtilities;

namespace GlucoTrack.API.Identity;

/// <summary>Builds links to the web app for one-time account actions and encodes Identity tokens for URLs.</summary>
public sealed class AuthLinks(IConfiguration configuration)
{
    private Uri BaseUrl => new(configuration["App:PublicWebBaseUrl"] ?? "http://localhost:8080");

    public static string EncodeToken(string token) => WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token));

    public static string? DecodeToken(string code)
    {
        try
        {
            return Encoding.UTF8.GetString(WebEncoders.Base64UrlDecode(code));
        }
        catch (FormatException)
        {
            return null;
        }
    }

    public Uri ConfirmEmail(Guid userId, string token) =>
        Build("confirm-email", new Dictionary<string, string?> { ["userId"] = userId.ToString(), ["code"] = EncodeToken(token) });

    public Uri ResetPassword(string email, string token) =>
        Build("reset-password", new Dictionary<string, string?> { ["email"] = email, ["code"] = EncodeToken(token) });

    public Uri GuardianConsent(Guid userId, string token) =>
        Build("guardian-consent", new Dictionary<string, string?> { ["userId"] = userId.ToString(), ["code"] = EncodeToken(token) });

    public Uri ForgotPassword() => new(BaseUrl, "forgot-password");

    public Uri SignIn() => new(BaseUrl, "login");

    private Uri Build(string path, Dictionary<string, string?> query) =>
        new(QueryHelpers.AddQueryString(new Uri(BaseUrl, path).ToString(), query));
}
