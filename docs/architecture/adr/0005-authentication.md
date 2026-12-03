# ADR-0005: Authentication

**Status:** Proposed — needs confirmation before development step 5.

**Requirements.** Registration, email verification, password reset, MFA, account deletion,
sessions for web and mobile, no custom cryptography.

**Proposal.** ASP.NET Core Identity (EF Core stores in PostgreSQL) for credentials, lockout,
email confirmation, TOTP MFA and recovery codes, with:

- **Web:** secure, `HttpOnly`, `SameSite=Strict` cookie session through the same-origin nginx proxy
  (no tokens in JavaScript-accessible storage), antiforgery for state-changing requests.
- **Mobile:** short-lived access token + rotating refresh token stored in `expo-secure-store`;
  optional biometric unlock gates access to the stored token.

**Alternatives.** An external identity provider (Keycloak self-hosted, or a managed OIDC
service) offloads MFA/recovery flows but adds an operated component or a processor handling
health-adjacent personal data (GDPR processor agreement and transfer assessment required).

**Open questions for the product owner:** managed vs self-hosted identity; transactional email
provider; social login (not recommended initially).
