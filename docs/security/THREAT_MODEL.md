# DIALOG — Threat model (STRIDE)

Status: initial version, 2026-12-04. Scope: the code in this repository and the demo deployment
described in `docs/deployment/DEPLOYMENT_GUIDE.md`. Synthetic data only. Not a certification.

## Verified architecture (not the planned OCI/R2/Caddy design)

The brief lists OCI, Cloudflare R2 and Caddy. **None of these is in use.** Verified state:

| Component     | Actual                                                      | Evidence                                   |
| ------------- | ----------------------------------------------------------- | ------------------------------------------ |
| Web           | React SPA on Vercel (`dialogglobal.vercel.app`)             | `vercel.json`                              |
| API           | ASP.NET Core 10 container on Render free (`*.onrender.com`) | `render.yaml`, `infrastructure/docker/`    |
| Database      | Neon PostgreSQL (managed, TLS required)                     | `DATABASE_URL` alias, `PostgresUrl`        |
| Email         | Brevo transactional HTTP API                                | `BrevoApiEmailSender.cs`                   |
| File storage  | **None** (no upload endpoints exist)                        | controller inventory                       |
| AI            | **None implemented** (module marked "planned")              | controller inventory                       |
| Mobile        | Expo app shell; no data screens yet                         | `apps/mobile`                              |
| Reverse proxy | Vercel rewrite → Render edge → container                    | `vercel.json` rewrites, `ForwardLimit = 2` |

## Data-flow diagram

```mermaid
flowchart LR
  U[Browser / installed PWA] -- HTTPS, same-origin /api --> V[Vercel edge<br/>static SPA + rewrite]
  M[Mobile app<br/>bearer tokens] -. HTTPS .-> R
  V -- HTTPS --> R[Render edge]
  A[Attacker] -. direct HTTPS to *.onrender.com .-> R
  R --> API[ASP.NET Core API<br/>auth, rate limit, controllers]
  API --> ID[ASP.NET Identity<br/>cookie / opaque bearer]
  API --> SVC[Application services<br/>ownership from principal]
  SVC --> DB[(Neon PostgreSQL<br/>health data, identity,<br/>audit log, DP keys)]
  API -- HTTPS api-key --> B[Brevo API]
  B --> MB[User mailbox]
  classDef tb stroke-dasharray: 4 4
```

Trust boundaries: (1) internet → Vercel/Render edges; (2) edge → API container; (3) API → Neon
(network + DB role); (4) API → Brevo (API key); (5) email links back into the app. R2, AI providers
and other integrations do not exist yet; they must be added to this model before they are built.

## Assets

| Asset                                             | Classification                                               |
| ------------------------------------------------- | ------------------------------------------------------------ |
| Glucose readings, meals, health profile, consents | Special-category health data (GDPR Art. 9) — demo: synthetic |
| Email, display name, language                     | Personal data                                                |
| Password hashes, MFA secrets, recovery codes      | Authentication secrets                                       |
| Session cookies, bearer/refresh tokens            | Credentials                                                  |
| Data Protection key ring (in DB)                  | Master secret: signs cookies, tokens, email links            |
| `DATABASE_URL`, `BREVO_API_KEY`                   | Infrastructure secrets (Render env)                          |
| Audit log                                         | Security records (user id + time)                            |

## Entry points

24 HTTP endpoints under `/api/v1` (see `AUTHORIZATION_MATRIX.md`), `/health/live`, `/health/ready`,
email links (`/confirm-email`, `/reset-password` on the web app), Render/Vercel/Neon/Brevo/GitHub
dashboards (owner accounts), GitHub Actions CI.

## STRIDE

| Threat                     | Scenario                                             | Existing controls                                      | Gap / finding                                                                   |
| -------------------------- | ---------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------- |
| **S**poofing               | Credential stuffing / brute force on login           | Identity PBKDF2, lockout 5→15 min, per-IP limit 10/min | Per-IP limit bypassable via direct origin + spoofed `X-Forwarded-For` (SEC-001) |
| S                          | Stolen session used to change password / disable MFA | Password re-check                                      | Re-check has no lockout and no strict limit (SEC-004)                           |
| S                          | Forged cookie/token with stolen DB dump              | DP keys in DB                                          | Keys not encrypted at rest (SEC-006)                                            |
| **T**ampering              | Change another user's record (IDOR)                  | Every query filters by principal user id; GUID v7 ids  | Covered for readings; meals/profile tests missing (SEC-011)                     |
| T                          | Mass assignment / owner id in body                   | Explicit request records; owner never read from body   | None found                                                                      |
| T                          | SQL injection                                        | EF Core LINQ only; no raw SQL found (grep)             | None found                                                                      |
| **R**epudiation            | User denies security action                          | `audit_logs` for auth events                           | No IP/correlation id (privacy trade-off, SEC-015)                               |
| **I**nformation disclosure | Account enumeration                                  | Identical responses for unknown emails                 | Timing differences (SEC-003, potential)                                         |
| I                          | Error details / stack traces                         | `GlobalExceptionHandler`, problem details              | None found                                                                      |
| I                          | Health data in logs / URLs                           | Ids only in routes; EF param logging off               | None found                                                                      |
| I                          | DB compromise via over-privileged app role           | Runtime role design in compose                         | Demo runs as owner role (SEC-007)                                               |
| **D**enial of service      | Email bombing / Brevo quota (300/day) exhaustion     | Per-IP auth limit                                      | No per-recipient limit; per-IP bypass (SEC-002)                                 |
| D                          | Expensive queries                                    | Page size ≤100, statistics period limits, body 1 MiB   | Free Render instance has no autoscale (accepted)                                |
| **E**levation of privilege | User → admin                                         | No admin endpoints or roles in use                     | Not applicable yet                                                              |
| E                          | Supply chain (CI action, npm, NuGet)                 | Lockfiles, central versions, `contents: read`          | Actions on mutable tags (SEC-009); no scanning in CI (SEC-012)                  |

## Attack paths worth prioritizing

1. Bypass Vercel → call Render origin with rotating `X-Forwarded-For` → unlimited login attempts
   across many accounts (stuffing) and unlimited reset/confirmation emails (SEC-001 + SEC-002).
2. Neon credential leak → read DP keys → forge any user's session (SEC-006 + SEC-007).
3. Stolen browser session → guess password via `/users/me/*` confirmation endpoints → take over
   account and disable MFA (SEC-004).
