using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using GlucoTrack.Infrastructure.Identity;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace GlucoTrack.UnitTests.Infrastructure;

public sealed class DataProtectionKeyEncryptionTests : IDisposable
{
    private readonly DirectoryInfo _keys = Directory.CreateTempSubdirectory("dp-keys-");

    public void Dispose() => _keys.Delete(recursive: true);

    private static string CertificateBase64()
    {
        using var rsa = RSA.Create(2048);
        var request = new CertificateRequest("CN=DIALOG test key encryption", rsa, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
        using var certificate = request.CreateSelfSigned(DateTimeOffset.UtcNow.AddDays(-1), DateTimeOffset.UtcNow.AddYears(1));
        return Convert.ToBase64String(certificate.Export(X509ContentType.Pfx));
    }

    private IDataProtector Protector(string? certificate)
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { [DataProtectionKeyEncryption.CertificateKey] = certificate })
            .Build();
        var services = new ServiceCollection();
        var builder = services.AddDataProtection().SetApplicationName("GlucoTrack").PersistKeysToFileSystem(_keys);
        DataProtectionKeyEncryption.Configure(builder, configuration);
        return services.BuildServiceProvider().GetRequiredService<IDataProtectionProvider>().CreateProtector("test");
    }

    [Fact]
    public void Keys_are_encrypted_at_rest_and_readable_by_another_instance_with_the_certificate()
    {
        var certificate = CertificateBase64();
        var payload = Protector(certificate).Protect("payload");

        var xml = string.Concat(_keys.GetFiles("*.xml").Select(f => File.ReadAllText(f.FullName)));
        Assert.Contains("encryptedSecret", xml, StringComparison.Ordinal);
        Assert.DoesNotContain("<value>", xml, StringComparison.Ordinal);

        Assert.Equal("payload", Protector(certificate).Unprotect(payload));
    }

    [Fact]
    public void Without_a_certificate_keys_stay_unencrypted_as_before()
    {
        _ = Protector(null).Protect("payload");
        var xml = string.Concat(_keys.GetFiles("*.xml").Select(f => File.ReadAllText(f.FullName)));
        Assert.Contains("<value>", xml, StringComparison.Ordinal);
    }

    [Fact]
    public void Invalid_certificate_value_fails_without_echoing_it()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { [DataProtectionKeyEncryption.CertificateKey] = "not-base64-SECRETVALUE" })
            .Build();
        var builder = new ServiceCollection().AddDataProtection();
        var error = Assert.Throws<InvalidOperationException>(() => DataProtectionKeyEncryption.Configure(builder, configuration));
        Assert.DoesNotContain("SECRETVALUE", error.Message, StringComparison.Ordinal);
    }
}
