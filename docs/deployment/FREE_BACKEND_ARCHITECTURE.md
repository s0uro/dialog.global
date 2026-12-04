# DIALOG — Free-tier deployment architecture (demo)

> **Not pursued (2026-12-04):** Oracle Cloud could not be used. The demo runs on Render, Neon and
> Brevo instead. See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md). This plan is kept for a later
> move to a VM.

Status: plan (phase 2). Applies to an **online demo with synthetic data only**. See
[INFRASTRUCTURE_AUDIT.md](INFRASTRUCTURE_AUDIT.md) for the starting point and the verified
free-tier limits.

## 1. Overview

```
                        ┌──────────────── Vercel (Hobby) ─────────────────┐
  Browser ──HTTPS──────▶│ https://dialog.cy   static React build (apps/web)│
     │                  └──────────────────────────────────────────────────┘
     │ fetch(credentials: include)  — CORS allowlist, SameSite=Strict cookie (same site)
     ▼
  ┌──────────────────── OCI Always Free VM (Frankfurt, Ampere A1, Ubuntu 24.04 arm64) ────────────────────┐
  │  :443/:80 ──▶ caddy  (Let's Encrypt, HTTP→HTTPS, security headers, access log without query strings) │
  │                 │ network "edge"                                                                     │
  │                 ▼                                                                                    │
  │               api  (GlucoTrack.API, non-root, read-only FS)  ── network "data" (internal) ──▶ postgres│
  │                 │                                                     ▲          (volume pgdata,     │
  │                 │                                                     │           no published port) │
  │               migrate (one-shot, schema owner) ───────────────────────┘                              │
  │  host cron: backup.sh ── pg_dump | gzip | openssl enc ──▶ /var/backups/dialog (7 days) ──▶ R2 bucket  │
  └───────────────────────┬──────────────────────────────────────────────────────────────────────────────┘
                          │ HTTPS (server side only)
          ┌───────────────┴────────────────┐
          ▼                                ▼
   Cloudflare R2 (private buckets)   Brevo transactional API (smtp-relay as fallback)
   dialog-files, dialog-backups      sender no-reply@dialog.cy, inbox support@dialog.cy (separate mailbox)
```

Mobile (Expo) calls `https://api.dialog.cy` with bearer tokens. CORS does not apply to native
apps.

## 2. Decisions

| #   | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Why                                                                                                                                                                                                |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **One A1 VM, 2 OCPU / 12 GB, 100 GB boot volume** (the free total is 200 GB).                                                                                                                                                                                                                                                                                                                                                                                               | Fits the whole Always Free A1 allowance. API, PostgreSQL and Caddy together need about 2–3 GB of RAM.                                                                                              |
| D2  | **Images are built on the VM** (`docker compose build`) from a git checkout. There is no container registry.                                                                                                                                                                                                                                                                                                                                                                | Free and simple. The .NET and PostgreSQL images are multi-arch (arm64). CI already proves the images build.                                                                                        |
| D3  | **Caddy** is the only public container (ports 80/443). The API and PostgreSQL sit on Docker networks. The `data` network is `internal: true`.                                                                                                                                                                                                                                                                                                                               | Automatic HTTPS and renewal. PostgreSQL is never reachable from the internet.                                                                                                                      |
| D4  | **PostgreSQL 17 in Docker**, with a named volume and two roles (owner for migrations, `glucotrack_app` at runtime).                                                                                                                                                                                                                                                                                                                                                         | Reuses the existing role scripts and migration command.                                                                                                                                            |
| D5  | **Data Protection keys in PostgreSQL** (`DataProtection__UseDatabase=true`).                                                                                                                                                                                                                                                                                                                                                                                                | One backup covers users, sessions and keys. A restore does not sign everyone out.                                                                                                                  |
| D6  | **The web app calls `https://api.dialog.cy` directly** (`VITE_API_BASE_URL=https://api.dialog.cy`; the client adds `/api/v1`). CORS allows only the configured origins. The Vercel CSP `connect-src` lists the API origin.                                                                                                                                                                                                                                                  | This was requested. Keeps Vercel a pure static host, and the frontend deploys independently of OCI. The cookie stays `SameSite=Strict`, because `dialog.cy` and `api.dialog.cy` are the same site. |
| D7  | **Forwarded headers:** trust exactly one proxy (`ReverseProxy__ForwardLimit=1`, Caddy).                                                                                                                                                                                                                                                                                                                                                                                     | Per-IP rate limits must not be spoofable.                                                                                                                                                          |
| D8  | **`AllowedHosts=api.dialog.cy`**.                                                                                                                                                                                                                                                                                                                                                                                                                                           | Rejects requests with a forged Host header.                                                                                                                                                        |
| D9  | **Email through the Brevo HTTP API**, with bounded retries (3 attempts, exponential backoff, for network errors, 429 and 5xx only). SMTP remains a supported alternative, and the disabled sender is used when neither is configured.                                                                                                                                                                                                                                       | The API reports errors precisely and works over HTTPS (port 443). Retries avoid losing confirmation and reset emails.                                                                              |
| D10 | **File storage through an `IFileStorage` abstraction.** Cloudflare R2 through the S3 API (AWSSDK.S3) is the production provider. Uploads always pass through the API, which validates extension, declared MIME type, content signature and size. Downloads use presigned GET URLs that expire after 5 minutes, issued only to the owner.                                                                                                                                    | Credentials never leave the server. Validation cannot be bypassed by uploading straight to the bucket. The provider can be swapped later.                                                          |
| D11 | **Support:**<br>• Anonymous `POST /api/v1/support/contact`: validated, honeypot field, strict rate limit (3 per 10 minutes per IP), stored as a ticket, notification to the support inbox, confirmation to the sender.<br>• Admin-only ticket endpoints under `/api/v1/admin/...` (role `Admin`). Every admin action is audit-logged.<br>• The admin role is granted only from the server console (`dotnet GlucoTrack.API.dll grant-admin <email>`), never through the API. | No public administrative surface. No fake support system.                                                                                                                                          |
| D12 | **Backups:** a nightly `pg_dump -Fc`, compressed and encrypted with AES-256 (passphrase in the server `.env`, also stored offline by the owner). 7 days kept on the VM. Copied to a private R2 bucket with a 30-day lifecycle rule. A restore script is included and is tested locally.                                                                                                                                                                                     | The VM can be reclaimed or lost, so a copy off the VM is the real backup. Encryption keeps a leaked bucket harmless.                                                                               |
| D13 | **No Worker container yet.**                                                                                                                                                                                                                                                                                                                                                                                                                                                | It has no jobs (ADR-0004). It is added with the first background feature.                                                                                                                          |
| D14 | **No Redis, RabbitMQ or Kubernetes.**                                                                                                                                                                                                                                                                                                                                                                                                                                       | No requirement justifies them at demo scale.                                                                                                                                                       |
| D15 | **Deploys are manual** (an SSH command runs `scripts/deploy.sh` on the VM). CI builds and tests but never deploys.                                                                                                                                                                                                                                                                                                                                                          | The brief asks for no automatic production deploys until secrets and configuration are verified.                                                                                                   |

## 3. Configuration (server `.env` → container settings)

The server `.env` uses the names from the brief. `docker-compose.prod.yml` maps them to the
ASP.NET configuration keys the application already reads, so the application code does not
depend on the deployment naming.

| `.env` variable                                                                              | Container setting                                  | Notes                                                                             |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------- |
| `API_DOMAIN`                                                                                 | Caddy site address, `AllowedHosts`                 | e.g. `api.dialog.cy`                                                              |
| `FRONTEND_ORIGIN`                                                                            | `Cors__AllowedOrigins__0`, `App__PublicWebBaseUrl` | e.g. `https://dialog.cy`                                                          |
| `FRONTEND_ORIGIN_ALT` (optional)                                                             | `Cors__AllowedOrigins__1`                          | e.g. `https://www.dialog.cy`                                                      |
| `POSTGRES_PASSWORD`                                                                          | owner role (migrations only)                       | random, ≥ 32 characters                                                           |
| `APP_DB_PASSWORD`                                                                            | `glucotrack_app` role                              | random, ≥ 32 characters                                                           |
| `DATABASE_CONNECTION_STRING`                                                                 | `ConnectionStrings__GlucoTrack`                    | composed in compose from the app password. Override only for an external database |
| `BREVO_API_KEY`                                                                              | `Email__Brevo__ApiKey`                             | Brevo → SMTP & API → API keys                                                     |
| `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME`                                                    | `Email__FromAddress`, `Email__FromName`            | sender must be verified or the domain authenticated                               |
| `SUPPORT_INBOX_EMAIL`                                                                        | `Support__InboxAddress`                            | where contact-form notifications go                                               |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_ENDPOINT` | `Storage__R2__*`                                   | token scoped to the file bucket only                                              |
| `BACKUP_ENCRYPTION_PASSPHRASE`, `R2_BACKUP_BUCKET` (+ a backup-only R2 key)                  | used by `backup.sh` on the host                    | never passed to the API container                                                 |
| `ASPNETCORE_ENVIRONMENT`                                                                     | same                                               | `Production`                                                                      |
| `ASPNETCORE_URLS`                                                                            | same                                               | `http://+:8080` (inside the network only)                                         |

`JWT_SECRET` is deliberately absent, because the API does not use JWT (see the audit, §1).

## 4. Resource budget (12 GB RAM, 2 OCPU)

| Container          | Memory limit                  | CPU limit |
| ------------------ | ----------------------------- | --------- |
| postgres           | 2 GB (`shared_buffers=512MB`) | 1.0       |
| api                | 1 GB                          | 1.0       |
| caddy              | 256 MB                        | 0.5       |
| migrate (one-shot) | 512 MB                        | 0.5       |

That leaves about 8 GB for the OS, page cache and builds. Docker logs use the `json-file` driver
with rotation (10 MB × 5 per container).

## 5. Free-tier risks and how they are handled

| Risk                                                                                                                                              | Handling                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Idle reclamation.** The VM may be reclaimed if 95th-percentile CPU, network and memory all stay below 20% for 7 days. A quiet demo can qualify. | The off-VM encrypted backups (D12) and a scripted rebuild (`ORACLE_CLOUD_SETUP.md`) bound the loss to one day of demo data. Upgrading the account to Pay As You Go removes this rule but enables billing, so it needs the owner's explicit approval. **No uptime is promised.** |
| A1 capacity is often unavailable at creation time                                                                                                 | Retry creation later, or start with 1 OCPU / 6 GB and resize.                                                                                                                                                                                                                   |
| Brevo: 300 emails per day                                                                                                                         | Enough for a demo. Contact-form rate limits protect the quota.                                                                                                                                                                                                                  |
| R2: 10 GB storage and the operation quotas                                                                                                        | Small file size limits. Backups are compressed and pruned after 30 days.                                                                                                                                                                                                        |
| Vercel Hobby is non-commercial                                                                                                                    | Acceptable for a demo. A commercial launch needs Vercel Pro (paid).                                                                                                                                                                                                             |
| Domain and mailbox are not free                                                                                                                   | `dialog.cy` costs about €20 per year at the registry, and a `support@` inbox needs a mail host. Both are owner decisions.                                                                                                                                                       |

## 6. What stays out of scope until a real-patient launch

These are documented, not implemented:

- a DPIA and data processing agreements with Oracle, Cloudflare, Brevo and Vercel
- a qualified legal review
- managed PostgreSQL with point-in-time recovery
- monitoring with alerting
- a penetration test
- incident response
- a data retention policy

Nothing in this setup should be described as GDPR-compliant or as a medical device. See
`SECURITY_CHECKLIST.md`.
