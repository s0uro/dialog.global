# DIALOG — Infrastructure audit

Date: 2026-12-04. Scope: the whole repository on `main` (commit `340a599`) and the hosting that is
configured today. This is phase 1 of the free-tier infrastructure work: nothing here has been
changed yet. Every statement below comes from reading the code or running it. Where something
could not be checked, the text says so.

## 1. Current architecture

```
pnpm monorepo
├── apps/web           React 19 + TypeScript + Vite 8, React Router 7, TanStack Query, Tailwind 4
├── apps/mobile        Expo 58 / React Native 0.88 (expo-router), shell screens only
├── packages/          api-client, shared-types, validation (zod), i18n (en/el), design-tokens
└── backend/           .NET 10, Clean Architecture modular monolith (ADR-0001)
    ├── src/GlucoTrack.Domain          entities, value objects (glucose units, meals, profiles, consents, audit)
    ├── src/GlucoTrack.Application     services, validators (FluentValidation), abstractions
    ├── src/GlucoTrack.Infrastructure  EF Core + Npgsql, Identity stores, MailKit SMTP, auditing
    ├── src/GlucoTrack.API             ASP.NET Core controllers, auth, rate limiting, health checks
    ├── src/GlucoTrack.Worker          generic host; no jobs yet (ADR-0004: Quartz with the first job)
    └── tests/                         Unit (85), Architecture (6), Integration with Testcontainers (44)
```

The structure the brief suggests (`DIALOG.Api`, `DIALOG.Application`, ...) already exists under the
`GlucoTrack.*` names. These are internal identifiers, kept on purpose (see
`docs/product/BRANDING_MIGRATION.md`). Renaming them would change the Data Protection application
name, cookie names and the migrations history, which would sign everyone out and invalidate tokens.
**Recommendation: keep the project names.**

### API surface (all under `/api/v1`, authenticated unless noted)

| Area                                  | Endpoints                                                                                                                                                |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth (anonymous, stricter rate limit) | `POST auth/register`, `confirm-email`, `resend-confirmation`, `login`, `refresh`, `logout`, `logout-everywhere`, `forgot-password`, `reset-password`     |
| Account                               | `GET users/me`, `PUT users/me/password`, MFA (`GET mfa`, `POST mfa/authenticator`, `mfa/enable`, `mfa/disable`, `mfa/recovery-codes`), `DELETE users/me` |
| Profile                               | `GET/PUT users/me/health-profile`, `GET/PUT users/me/preferences`, `GET users/me/consents`, `GET users/me/consents/history`, `POST users/me/consents`    |
| Glucose                               | `GET/POST glucose-readings`, `GET/PUT/DELETE glucose-readings/{id}`, `GET statistics`, `GET daily-summary`                                               |
| Nutrition                             | `GET/POST meals`, `GET/PUT/DELETE meals/{id}`, `GET meals/daily-totals`                                                                                  |
| Dashboard                             | `GET dashboard`                                                                                                                                          |
| System (anonymous)                    | `GET system/info`                                                                                                                                        |
| Health (anonymous)                    | `GET /health/live` (process), `GET /health/ready` (database)                                                                                             |

Not implemented yet: medication, insulin records, activity, reports, PDF/CSV export, file uploads,
AI assistance, contact form, support tickets and admin features. Identity roles are registered,
but no role or admin policy is used anywhere.

### Authentication (actual, not assumed)

- ASP.NET Core Identity with PostgreSQL stores. Passwords are hashed by Identity (PBKDF2), with a
  minimum length of 10. Lockout after 5 failures. Email confirmation is required. TOTP MFA with
  recovery codes.
- **Web:** HttpOnly session cookie `GlucoTrack.Session`, `SameSite=Strict`, Secure outside
  development.
- **Mobile:** Identity bearer tokens (`AddBearerToken`). These are opaque, protected by Data
  Protection: 15-minute access token, 14-day refresh token.
- **JWT is not used.** A `JWT_SECRET` variable is therefore not needed and must not be added. The
  equivalent secret material is the **Data Protection key ring**. It is persisted either in a
  directory (`DataProtection__KeysPath`) or in PostgreSQL (`DataProtection__UseDatabase=true`),
  and it must survive restarts and redeploys.
- Ownership is always taken from the authenticated identity (`ICurrentUser`), never from the
  request.

### Data

- PostgreSQL 17 (local and Testcontainers), EF Core 10 with Npgsql, snake_case, schema `glucotrack`.
- 3 migrations: `InitialIdentity`, `AddDataProtectionKeys`, `AddHealthData`.
- Two roles by design:
  - an owner role, used only by `dotnet GlucoTrack.API.dll migrate`
  - `glucotrack_app`, used by the API at runtime, with DML only
- Indexes exist for every per-user time query. No N+1 queries were found during the performance
  audit.

### Email

- `IEmailSender` (Application) is implemented by `SmtpEmailSender` (MailKit). If no SMTP host is
  configured, `DisabledEmailSender` is used instead.
- Composed messages, in English and Greek: confirm email, reset password, account deleted.
- Delivery happens inside the request. A failure is caught and logged by `AuthController`, so
  registration does not fail because of email. There is **no retry**.
- Brevo is currently used through its **SMTP relay**. There is no Brevo HTTP API integration.

### Security controls already present

- Global rate limiter: 120 requests/min per user or IP. Auth endpoints: 10/min per IP.
- CORS: strict allowlist from `Cors:AllowedOrigins`, credentials allowed, no wildcard. The
  allowlist is empty by default.
- Security headers middleware: nosniff, frame DENY, `no-referrer`, a restrictive CSP for API
  responses, and `Cache-Control: no-store` on API responses.
- HSTS outside development, and optional HTTPS redirection.
- Forwarded headers are trusted only when `ReverseProxy:TrustForwardedHeaders=true`, with a
  configurable forward limit.
- Global exception handler: problem+json, no exception details for 500s, traceId only.
- Request body limit of 1 MiB by default. Upload endpoints must opt in to a larger limit.
- JSON console logs. Integration tests check that sensitive values are not logged on the
  covered paths.
- Audit log table for account and consent actions.
- API container: chiseled .NET image, non-root (UID 1654), read-only root filesystem in compose,
  `no-new-privileges`.

## 2. Deployment configuration found

> **Update 2026-12-04:** at the user's request, `render.yaml`, `deploy-backend.yml`,
> `keep-api-awake.yml` and the Vercel rewrites to Render were removed from the repository after
> this audit. The table below records the state at audit time.

| File                                                                                             | Purpose                                                                                                                      | Status                                                                                                    |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `docker-compose.yml`                                                                             | Full local stack: postgres, migrate, api, worker, web (nginx), mailpit                                                       | Works. Run in CI as a smoke test (register → email). Postgres is bound to `127.0.0.1` only                |
| `infrastructure/docker/api.Dockerfile`                                                           | Multi-stage, chiseled, non-root                                                                                              | Works                                                                                                     |
| `infrastructure/docker/worker.Dockerfile`, `web.Dockerfile`, `infrastructure/nginx/default.conf` | Worker image and self-hosted web                                                                                             | Work. On Vercel the web container is not needed                                                           |
| `infrastructure/database/init/01-roles.sh`, `bootstrap-app-role.sql`                             | Owner and app role setup (compose, managed PostgreSQL)                                                                       | Works. Ran successfully against Neon on 2026-12-04                                                        |
| `render.yaml`                                                                                    | Render free web service (Frankfurt)                                                                                          | Deployed. **The latest deploy crashed**: `ConnectionStrings__GlucoTrack` is empty in the Render dashboard |
| `.github/workflows/deploy-backend.yml`                                                           | Bootstrap role → migrations → Render deploy hook                                                                             | Ran successfully on 2026-12-04 against Neon                                                               |
| `.github/workflows/keep-api-awake.yml`                                                           | Pings Render so the free instance does not sleep                                                                             | Render-specific                                                                                           |
| `.github/workflows/ci.yml`                                                                       | JS: format, typecheck, lint, tests, web build, Metro bundle. Backend: build, tests. Containers: build and compose smoke test | Green on `340a599`                                                                                        |
| `vercel.json`                                                                                    | Vite build, SPA fallback, security headers and CSP, `/api` and `/health` rewrites to Render                                  | Live on `dialogglobal.vercel.app`                                                                         |
| `.env.example`, `apps/web/.env.example`, `apps/mobile/.env.example`                              | Local configuration                                                                                                          | Present. No production example                                                                            |

What runs today: web on Vercel (`dialogglobal.vercel.app`), API on Render (currently broken, see
above), database on Neon (Frankfurt, migrated, no users). There is no real user data anywhere.

## 3. Gaps against the target architecture

| Target                                                         | Present? | Notes                                                                                                    |
| -------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------- |
| Backend on OCI VM with Docker and Caddy (automatic HTTPS)      | No       | Need a production compose file, Caddyfile, VM bootstrap and documentation                                |
| Self-hosted PostgreSQL with persistent volume, private network | Partly   | Compose has it for local use. Needs a production variant without a host port, plus backups               |
| Backups and restore                                            | No       | No scripts. Offsite copy (R2) recommended, because an Always Free VM can be reclaimed                    |
| `api.dialog.cy` and `dialog.cy`                                | No       | Code and configuration use `dialogglobal.vercel.app`. **Domain ownership not confirmed** (see §5)        |
| Direct calls from the web app to `api.dialog.cy`               | No       | Web uses same-origin `/api` via Vercel rewrites. Needs a CORS allowlist and CSP `connect-src` (see §4.1) |
| Cloudflare R2 file storage                                     | No       | No storage abstraction and no upload feature yet                                                         |
| Brevo HTTP API with retries                                    | No       | SMTP relay works but has no retry                                                                        |
| Welcome and security-notification emails                       | No       | Only confirm, reset and deleted emails exist                                                             |
| Contact form, support tickets, admin access                    | No       | No endpoint, model or roles in use                                                                       |
| Production `.env.example` with the brief's variable names      | No       | Names differ from the ASP.NET convention (see §4.4)                                                      |
| Backup and monitoring docs, OCI and DNS guides                 | No       | `infrastructure/deployment/README.md` covers Render, Neon and Brevo only                                 |
| CI: Docker image and security checks                           | Partly   | Images are built and smoke-tested. No dependency vulnerability or secret scan yet                        |

## 4. Problems and risks found

1. **Cross-origin session cookie (important for the requested `api.dialog.cy`).** The web app
   currently relies on same-origin calls. Calling `https://api.dialog.cy` from
   `https://dialog.cy` needs three things:
   - `Cors:AllowedOrigins` set to the real origins
   - the Vercel CSP `connect-src` extended
   - `VITE_API_BASE_URL` set

   The `SameSite=Strict` cookie still works, because `dialog.cy` and `api.dialog.cy` are the
   same site, and the client already sends `credentials: 'include'`. Note: **the client adds
   `/api/v1` itself**, so the existing convention is `VITE_API_BASE_URL=https://api.dialog.cy`
   (without `/api/v1`). Setting the value from the brief would produce `/api/v1/api/v1/...`.

2. **The Render deployment is broken.** The latest Render deploy exits at startup because the
   connection string variable is empty. No users are affected. It becomes irrelevant once OCI
   replaces Render.
3. **Duplicated hosting configuration after the move.** Render (`render.yaml`, keep-awake
   workflow, deploy hook) and Neon (bootstrap via GitHub) will overlap with OCI. They should be
   retired in a separate, explicit step after OCI works, not deleted now.
4. **Two variable-naming conventions.** The brief's names (`DATABASE_CONNECTION_STRING`,
   `BREVO_API_KEY`, ...) versus ASP.NET configuration keys (`ConnectionStrings__GlucoTrack`,
   `Email__...`). Recommendation: use the brief's names in the server `.env`, and map them to
   ASP.NET keys in the production compose file. No application code depends on the brief's names.
5. **`AllowedHosts: "*"`.** Host-header filtering is open. Set `AllowedHosts=api.dialog.cy` in
   production.
6. **Forward limit.** Render needed `ReverseProxy__ForwardLimit=2`. Behind Caddy alone it must
   be `1`. Otherwise a client can forge its address and evade per-IP rate limits.
7. **No email retry.** A transient SMTP or API failure loses the confirmation or reset email.
   The user can request it again, but nothing retries automatically.
8. **No offsite backups.** Always Free compute can be reclaimed when idle, and A1 capacity is not
   guaranteed. A backup kept only on the VM is not a backup.
9. **A secret was pasted in chat on 2026-12-04** (a Brevo SMTP key). The user has deleted it and
   issued a new one. Keys must only ever be entered in provider dashboards and server `.env` files.
10. **Mobile identifiers** (`app.glucotrack.mobile`, scheme `glucotrack`) are store identifiers.
    Leave them unchanged.
11. **Health data.** The legal assessment (DPIA, data processing agreements) has not been done.
    The deployment must be presented as a **demo with synthetic data only**.

## 5. Verified free-tier facts and cost risks (checked 2026-12-04)

| Service            | Free allowance                                                                                                                                                                                                                                                                                                               | Source / caveat                                                                                                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OCI Always Free    | Ampere A1: **1,500 OCPU-hours and 9,000 GB-hours per month, i.e. 2 OCPU and 12 GB RAM in total** (reduced from 4/24). 200 GB block storage in total. Free only in the home region. Idle instances (95th-percentile CPU, network and memory below 20% over 7 days) may be reclaimed. A1 capacity is often unavailable. No SLA | [Oracle Always Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)                                                              |
| Cloudflare R2      | 10 GB-month storage, 1 M Class A and 10 M Class B operations per month (Standard class only). Free egress. Beyond that: $0.015/GB-month                                                                                                                                                                                      | [R2 pricing](https://developers.cloudflare.com/r2/pricing/). Needs a Cloudflare account with a payment method on file to enable R2                                                        |
| Brevo Free         | 300 emails per day                                                                                                                                                                                                                                                                                                           | [Brevo free-plan limits](https://help.brevo.com/hc/en-us/articles/208580669). Not confirmed whether API sends share the same cap. Assume yes                                              |
| Vercel Hobby       | Personal, **non-commercial** use only                                                                                                                                                                                                                                                                                        | [Vercel fair use](https://vercel.com/docs/limits/fair-use-guidelines). A commercial DIALOG would need Pro                                                                                 |
| GitHub Actions     | 2,000 minutes per month for private repositories                                                                                                                                                                                                                                                                             | The account was locked for billing earlier today and was unlocked after the card was updated                                                                                              |
| `dialog.cy` domain | **Not free.** Registry fee €20 per year (registrar prices can be much higher)                                                                                                                                                                                                                                                | [nic.cy fees](https://nic.cy/fees/). Eligibility for direct `.cy` registration not verified. **The user said earlier that they own no domain**: this must be resolved before any DNS step |

Costs outside €0: the domain, a mailbox for `support@dialog.cy` (Brevo does not provide an
inbox), and anything above the allowances. Upgrading OCI to Pay As You Go removes the idle
reclamation risk but enables billing. That requires explicit approval.

## 6. Recommended implementation sequence

1. **Phase 2 — Plan.** Write `FREE_BACKEND_ARCHITECTURE.md` with the diagram and decisions:
   - direct calls to `api.dialog.cy` with CORS
   - Data Protection keys in PostgreSQL
   - variable mapping
   - backup strategy
2. **Phase 3 — Backend preparation.** Production configuration: `AllowedHosts`, CORS origins and
   forward limit from environment variables. Production `.env.example`. No behaviour change in
   development.
3. **Phase 4 — Storage.** `IFileStorage` abstraction, an R2 (S3-compatible) implementation and a
   local/disabled implementation, validation (extension, MIME type, content sniffing, size), and
   private presigned URLs. Only one storage dependency (AWS S3 SDK), justified because R2 is
   S3-compatible.
4. **Phase 5 — Email and support.**
   - Brevo HTTP API sender with bounded retries, keeping SMTP as an option.
   - Welcome and security-notification emails.
   - Contact endpoint: validation, rate limit, honeypot, a ticket table, notification to the
     support team and confirmation to the user.
   - Admin role and policy, with ticket access for admins only.
5. **Phase 6 — Docker and Caddy.**
   - `docker-compose.prod.yml`: Caddy, api, postgres and a one-shot migrate job. Postgres on an
     internal network with no published port. Resource limits and health checks.
   - `Caddyfile` with automatic HTTPS and headers.
   - Backup and restore scripts with an offsite copy to R2.
6. **Phase 7 — CI and security.**
   - Add a dependency vulnerability check (`dotnet list package --vulnerable`, `pnpm audit`) and
     a compose configuration check.
   - Keep production deploys manual until secrets are verified.
7. **Phase 8 — Documentation and verification.** The ten documents in `docs/deployment/`, full
   test run, and a local production-compose smoke test.

The steps that need the account owner and cannot be done from the repository, each with
explicit approval:

- creating the OCI VM
- buying or confirming `dialog.cy`
- creating DNS records
- creating the R2 bucket and keys
- verifying the Brevo domain
- setting Vercel environment variables
- retiring Render and Neon
