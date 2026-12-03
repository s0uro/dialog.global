# GlucoTrack — Security

Security is a core requirement: GlucoTrack processes **special-category health data**.
This document records implemented controls, planned controls and open risks. It is not a
certification.

## Implemented (foundation)

| Control                                                                                                                                              | Where                                     |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Security headers: CSP (`default-src 'none'` for API), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, COOP | `SecurityHeadersMiddleware`, nginx        |
| `Cache-Control: no-store` on API responses                                                                                                           | `SecurityHeadersMiddleware`               |
| HSTS in non-development; optional HTTPS redirection                                                                                                  | API pipeline                              |
| No `Server` header; `server_tokens off`                                                                                                              | Kestrel, nginx                            |
| Global rate limiting with 429 problem details                                                                                                        | API                                       |
| Request body limit 1 MiB (API and nginx)                                                                                                             | Kestrel, nginx                            |
| Problem details without stack traces or exception messages; unexpected errors logged server-side                                                     | `GlobalExceptionHandler`                  |
| Forwarded headers trusted only when explicitly configured                                                                                            | `ReverseProxy:TrustForwardedHeaders`      |
| CORS deny-by-default (explicit allow-list only)                                                                                                      | API                                       |
| OpenAPI/Swagger disabled in production by default                                                                                                    | API (tested)                              |
| User identity only from validated principal (`ICurrentUser`)                                                                                         | API/Application (tested)                  |
| Least-privilege DB roles (runtime role has no DDL)                                                                                                   | `infrastructure/database/init` (verified) |
| SCRAM-SHA-256 DB auth; DB port bound to localhost                                                                                                    | docker-compose                            |
| Non-root containers (chiseled .NET, unprivileged nginx), read-only root FS, `no-new-privileges`                                                      | Dockerfiles, compose                      |
| No secrets in source: `.env` git-ignored, random local passwords (`scripts/dev-setup.sh`), connection strings from environment                       | repo                                      |
| Self-hosted fonts, no third-party scripts, strict web CSP                                                                                            | web                                       |
| Dependency pinning (central NuGet versions, pnpm lockfile)                                                                                           | repo                                      |

## Implemented (authentication, step 5)

- ASP.NET Core Identity; passwords hashed with Identity's PBKDF2 hasher. Minimum 10 characters
  (passphrases encouraged, no composition rules, max 128), 4 unique characters.
- Email confirmation required before sign-in; links expire after 24 h and are single-use for resets.
- Lockout: 5 failed attempts → 15 minutes (also for wrong MFA codes).
- TOTP MFA (authenticator app) with 10 single-use recovery codes; disabling or regenerating requires the password.
- Web: `HttpOnly`, `Secure` (outside Development), `SameSite=Strict` session cookie; no tokens in JS storage.
  Mobile: 15-min access tokens, 14-day refresh tokens bound to the security stamp.
- Password change/reset, MFA changes and "sign out everywhere" rotate the security stamp,
  invalidating other sessions (cookies re-validated every 5 min) and all refresh tokens.
- Secure by default: every controller endpoint requires authentication unless explicitly `[AllowAnonymous]`.
- No account enumeration: register, resend-confirmation and forgot-password answer the same for unknown emails.
- Auth endpoints: 10 requests/min per IP; other endpoints limited per user when signed in.
- Audit log (`audit_logs`) of security events (register, confirm, login success/failure, lockout,
  logout, password, MFA, deletion) with user id and time only — no IP, no health data.
- Account deletion requires the password; removes the user and Identity data in one operation.
- Data Protection key ring persisted outside the container image (volume); never in source control.

## Planned (by phase)

- **Authentication follow-ups:** breached-password check (k-anonymity), email change flow, session/device list,
  WebAuthn/passkeys, managed transactional email provider, audit-log retention job.
- **Authorization:** policy-based, ownership enforced in every query; tests asserting user A cannot read/modify user B's data for every endpoint.
- **Audit logging** of security-relevant events (login, MFA changes, exports, sharing, deletion) without health values.
- **Encryption at rest:** managed-disk/volume encryption + encrypted backups; evaluate column-level encryption for free-text notes.
- **TLS** termination with modern ciphers in front of nginx; HSTS preload after domain decision.
- **Secrets** in a managed secret store in production; rotation procedure.
- **Supply chain:** Dependabot/Renovate, `dotnet list package --vulnerable`, `pnpm audit`, container image scanning, SBOM.
- **AI safety controls** (Module 11): see PRODUCT_SPEC.
- **Backup & recovery:** PITR backups, tested restores, documented RPO/RTO.
- Threat model (STRIDE) per module; external penetration test before public launch.

## Known limitations

- Rate limiting for anonymous requests partitions by IP; behind a proxy it requires `TrustForwardedHeaders`.
- Audit log entries keep the (pseudonymous) user id after account deletion; retention period still to be set.
- Sending email synchronously in the request: SMTP slowness delays the response (move to the Worker outbox later).
- The web CSP allows `'unsafe-inline'` styles (needed by charting libraries); scripts are not inlined.

## Reporting a vulnerability

See the root [SECURITY.md](../../SECURITY.md).
