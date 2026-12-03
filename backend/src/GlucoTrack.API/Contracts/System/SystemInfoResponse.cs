namespace GlucoTrack.API.Contracts.System;

/// <summary>Public, non-sensitive information about the running API.</summary>
/// <param name="Service">Service name.</param>
/// <param name="Version">Build version of the API.</param>
/// <param name="ApiVersion">The API version that served the request.</param>
/// <param name="ServerTimeUtc">Current server time (UTC), useful for client clock-skew checks.</param>
/// <param name="SupportedLanguages">Languages the platform is localized into (BCP 47 tags).</param>
public sealed record SystemInfoResponse(
    string Service,
    string Version,
    string ApiVersion,
    DateTimeOffset ServerTimeUtc,
    IReadOnlyList<string> SupportedLanguages);
