using System.Security.Cryptography.X509Certificates;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;

namespace GlucoTrack.Infrastructure.Identity;

/// <summary>
/// Encrypts the Data Protection key ring at rest with a certificate supplied as a secret
/// (<c>DataProtection:KeyEncryptionCertificate</c>: base64 PFX, optional
/// <c>DataProtection:KeyEncryptionCertificatePassword</c>). The key ring signs session cookies,
/// tokens and email links, so without this anyone who can read the key storage (database or volume)
/// could forge them. Keys written before the certificate was configured stay readable; new keys are
/// encrypted. See docs/security/SECRETS_MANAGEMENT.md for generation and rotation.
/// </summary>
public static class DataProtectionKeyEncryption
{
    public const string CertificateKey = "DataProtection:KeyEncryptionCertificate";
    public const string PasswordKey = "DataProtection:KeyEncryptionCertificatePassword";

    /// <summary>Returns true when key encryption was configured.</summary>
    public static bool Configure(IDataProtectionBuilder builder, IConfiguration configuration)
    {
        var encoded = configuration[CertificateKey];
        if (string.IsNullOrWhiteSpace(encoded))
        {
            return false;
        }

        byte[] pfx;
        try
        {
            pfx = Convert.FromBase64String(encoded.Trim());
        }
        catch (FormatException exception)
        {
            // Never include the value in the message.
            throw new InvalidOperationException($"{CertificateKey} is not valid base64.", exception);
        }

        var certificate = X509CertificateLoader.LoadPkcs12(pfx, configuration[PasswordKey], X509KeyStorageFlags.EphemeralKeySet);
        if (!certificate.HasPrivateKey)
        {
            throw new InvalidOperationException($"{CertificateKey} must contain the private key.");
        }

        builder.ProtectKeysWithCertificate(certificate).UnprotectKeysWithAnyCertificate(certificate);
        return true;
    }
}
