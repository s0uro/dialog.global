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

## Planned (by phase)

- **Authentication (step 5):** ASP.NET Core Identity, lockout, email verification, TOTP MFA,
  secure cookie sessions (web) / rotating refresh tokens in secure storage (mobile), per-user rate limits, auth-specific stricter limits. See ADR-0005.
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

- No authentication exists yet; the API exposes only non-sensitive endpoints.
- Rate limiting partitions by IP only; behind a proxy it requires `TrustForwardedHeaders`.
- The web CSP allows `'unsafe-inline'` styles (needed by charting libraries); scripts are not inlined.

## Reporting a vulnerability

See the root [SECURITY.md](../../SECURITY.md).
