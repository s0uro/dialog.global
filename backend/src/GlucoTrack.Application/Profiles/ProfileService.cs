using GlucoTrack.Application.Abstractions;
using GlucoTrack.Domain.Glucose;
using GlucoTrack.Domain.Profiles;

namespace GlucoTrack.Application.Profiles;

/// <summary>The signed-in user's diabetes profile and display preferences.</summary>
public sealed class ProfileService(
    ICurrentUser currentUser,
    IHealthProfileRepository profiles,
    IUnitOfWork unitOfWork,
    TimeProvider time)
{
    public async Task<HealthProfileResponse> GetHealthProfileAsync(CancellationToken cancellationToken)
    {
        var profile = await GetOrDefaultAsync(cancellationToken).ConfigureAwait(false);
        return ToResponse(profile);
    }

    public async Task<HealthProfileResponse> UpdateHealthProfileAsync(UpdateHealthProfileRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var profile = await GetOrCreateAsync(cancellationToken).ConfigureAwait(false);
        profile.UpdateDiabetesDetails(
            request.DiabetesType, request.DiagnosisYear, request.BirthYear,
            request.UsesInsulin, request.UsesGlucoseMonitor, time.GetUtcNow());
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        return ToResponse(profile);
    }

    public async Task<PreferencesResponse> GetPreferencesAsync(CancellationToken cancellationToken)
    {
        var profile = await GetOrDefaultAsync(cancellationToken).ConfigureAwait(false);
        return ToPreferences(profile);
    }

    public async Task<PreferencesResponse> UpdatePreferencesAsync(UpdatePreferencesRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var profile = await GetOrCreateAsync(cancellationToken).ConfigureAwait(false);
        profile.UpdatePreferences(
            request.GlucoseUnit,
            ToStoredMgPerDl(request.TargetLow, request.GlucoseUnit),
            ToStoredMgPerDl(request.TargetHigh, request.GlucoseUnit),
            request.TimeZone,
            time.GetUtcNow());
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        return ToPreferences(profile);
    }

    /// <summary>The stored profile, or an unsaved one with defaults (reading never creates rows).</summary>
    internal async Task<HealthProfile> GetOrDefaultAsync(CancellationToken cancellationToken) =>
        await profiles.FindAsync(currentUser.UserId, cancellationToken).ConfigureAwait(false)
        ?? HealthProfile.CreateDefault(currentUser.UserId, time.GetUtcNow());

    private async Task<HealthProfile> GetOrCreateAsync(CancellationToken cancellationToken)
    {
        var profile = await profiles.FindAsync(currentUser.UserId, cancellationToken).ConfigureAwait(false);
        if (profile is null)
        {
            profile = HealthProfile.CreateDefault(currentUser.UserId, time.GetUtcNow());
            profiles.Add(profile);
        }

        return profile;
    }

    /// <summary>Targets are stored in mg/dL with two decimals, enough to round-trip one-decimal mmol/L values.</summary>
    private static decimal ToStoredMgPerDl(decimal value, GlucoseUnit unit) =>
        Math.Round(unit == GlucoseUnit.MmolPerL ? value * GlucoseConcentration.MgPerDlPerMmolPerL : value, 2, MidpointRounding.AwayFromZero);

    internal static decimal Display(decimal mgPerDl, GlucoseUnit unit) =>
        unit == GlucoseUnit.MmolPerL
            ? Math.Round(mgPerDl / GlucoseConcentration.MgPerDlPerMmolPerL, 1, MidpointRounding.AwayFromZero)
            : Math.Round(mgPerDl, 0, MidpointRounding.AwayFromZero);

    private static HealthProfileResponse ToResponse(HealthProfile p) =>
        new(p.DiabetesType, p.DiagnosisYear, p.BirthYear, p.UsesInsulin, p.UsesGlucoseMonitor, p.UpdatedAtUtc);

    private static PreferencesResponse ToPreferences(HealthProfile p) =>
        new(p.GlucoseUnit, Display(p.TargetLowMgPerDl, p.GlucoseUnit), Display(p.TargetHighMgPerDl, p.GlucoseUnit),
            p.TargetLowMgPerDl, p.TargetHighMgPerDl, p.TimeZone, p.UpdatedAtUtc);
}
