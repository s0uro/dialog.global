namespace GlucoTrack.Domain.Consents;

/// <summary>Kinds of consent a user can give or withdraw.</summary>
public enum ConsentType
{
    /// <summary>Acceptance of the terms of service.</summary>
    TermsOfService = 1,

    /// <summary>Acknowledgement of the privacy policy.</summary>
    PrivacyPolicy = 2,

    /// <summary>Explicit consent to process health data (GDPR Art. 9(2)(a)).</summary>
    HealthDataProcessing = 3,

    /// <summary>Optional product news by email.</summary>
    ProductEmails = 4,
}
