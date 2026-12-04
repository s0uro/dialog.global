using FluentValidation;
using GlucoTrack.Domain.Consents;

namespace GlucoTrack.Application.Consents;

public sealed record ConsentResponse(ConsentType Type, bool Granted, string Version, DateTimeOffset RecordedAtUtc);

public sealed record RecordConsentRequest(ConsentType Type, string Version, bool Granted);

public sealed class RecordConsentRequestValidator : AbstractValidator<RecordConsentRequest>
{
    public RecordConsentRequestValidator()
    {
        RuleFor(r => r.Type).IsInEnum();
        RuleFor(r => r.Version).NotEmpty().MaximumLength(ConsentRecord.MaximumVersionLength)
            .Matches("^[A-Za-z0-9._-]+$").WithMessage("Version may contain letters, digits, '.', '_' and '-'.");
    }
}
