# ADR-0005: Authentication

**Status:** Accepted — implemented in development step 5 (backend). Revisit before public launch
(managed identity provider, transactional email provider).

**Requirements.** Registration, email verification, password reset, MFA, account deletion,
sessions for web and mobile, no custom cryptography.

**Decision.** ASP.NET Core Identity (EF Core stores in PostgreSQL) for credentials, lockout,
email confirmation, TOTP MFA and recovery codes, with:

- **Web:** secure, `HttpOnly`, `SameSite=Strict` cookie (`GlucoTrack.Session`, 12 h sliding)
  through the same-origin nginx proxy; no tokens in JavaScript-accessible storage.
- **Mobile:** short-lived access token (15 min) + refresh token (14 days) from Identity's bearer
  token handler, to be stored in `expo-secure-store` (step 11). Refresh tokens are rejected once
  the user's security stamp changes (password change/reset, MFA change, "sign out everywhere").
- One policy scheme picks bearer when an `Authorization: Bearer` header is present, otherwise the
  cookie. Every controller endpoint requires authentication unless marked `[AllowAnonymous]`.
- Tokens and cookies are protected with ASP.NET Core Data Protection; the key ring is persisted
  (`DataProtection:KeysPath`, a Docker volume locally) so sessions survive restarts.

**CSRF.** Instead of antiforgery tokens, the cookie is `SameSite=Strict`, the API accepts only
JSON bodies (cross-site JSON requires a CORS preflight) and no cross-origin clients are allowed by
default. If CORS origins are ever configured for cookie clients, antiforgery must be added.

**Alternatives.** An external identity provider (Keycloak self-hosted, or a managed OIDC
service) offloads MFA/recovery flows but adds an operated component or a processor handling
health-adjacent personal data (GDPR processor agreement and transfer assessment required).

**Open questions for the product owner:** managed vs self-hosted identity in the long term;
transactional email provider (any SMTP provider works today); social login (not recommended initially).
