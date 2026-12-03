# GlucoTrack — Development Guide

## Prerequisites

| Tool               | Version                | Notes                                                         |
| ------------------ | ---------------------- | ------------------------------------------------------------- |
| Node.js            | ≥ 22.18                | Runs `.ts` scripts natively                                   |
| pnpm               | 10 (`corepack enable`) |                                                               |
| .NET SDK           | 10.0.1xx               | `backend/global.json`                                         |
| Docker             | 24+ with Compose v2    | Required for integration tests (Testcontainers) and the stack |
| Expo Go / emulator | optional               | For running the mobile app                                    |

## First-time setup

```bash
scripts/dev-setup.sh          # creates .env with random passwords, installs deps
```

## Running

```bash
docker compose up -d postgres  # database only
scripts/run-api.sh             # API → http://localhost:5080 , Swagger → /swagger
pnpm dev:web                   # web → http://localhost:5173 (proxies /api to :5080)
pnpm dev:mobile                # Expo dev server; set EXPO_PUBLIC_API_BASE_URL (apps/mobile/.env.example)

docker compose up --build      # full stack → http://localhost:8080
```

## Testing

```bash
scripts/test-all.sh            # everything CI runs
pnpm test                      # all TS packages + web (Vitest) + mobile (Jest)
dotnet test backend/GlucoTrack.sln
pnpm --filter @glucotrack/mobile bundle:check   # verifies Metro can bundle Android
```

| Suite                          | What it covers                                                                                                                     |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `GlucoTrack.UnitTests`         | Domain logic, glucose conversion vs shared vectors                                                                                 |
| `GlucoTrack.ArchitectureTests` | Layer dependency rules                                                                                                             |
| `GlucoTrack.IntegrationTests`  | Real API + real PostgreSQL: health, versioning, problem details, headers, OpenAPI exposure, rate limiting, current-user resolution |
| `packages/*`                   | Conversions & rounding, Zod schemas, API client, translation key parity, locale/time-zone formatting, WCAG contrast of tokens      |
| `apps/web`                     | Components, routing, language switching, axe accessibility scans (en/el)                                                           |
| `apps/mobile`                  | Tab navigation, honest placeholders, language switching, service status                                                            |

## Environment variables

| Variable                                            | Used by     | Purpose                                                |
| --------------------------------------------------- | ----------- | ------------------------------------------------------ |
| `POSTGRES_PASSWORD`                                 | compose     | Schema owner (migrations)                              |
| `APP_DB_PASSWORD`                                   | compose     | Runtime DB role                                        |
| `ConnectionStrings__GlucoTrack`                     | API, Worker | Database connection (required)                         |
| `ASPNETCORE_ENVIRONMENT`                            | API         | `Development` enables Swagger                          |
| `OpenApi__Enabled`                                  | API         | Expose OpenAPI outside Development                     |
| `Cors__AllowedOrigins__0..n`                        | API         | Only for cross-origin clients                          |
| `RateLimiting__PermitsPerMinute`                    | API         | Default 120                                            |
| `RateLimiting__AuthPermitsPerMinute`                | API         | Auth endpoints, default 10 per IP                      |
| `App__PublicWebBaseUrl`                             | API         | Base URL used in email links                           |
| `DataProtection__KeysPath`                          | API         | Persistent key ring directory (required in production) |
| `Email__FromAddress`, `Email__FromName`             | API         | Sender of account emails                               |
| `Email__Smtp__Host/Port/Security/Username/Password` | API         | SMTP; empty host = emails only logged (subject)        |
| `ReverseProxy__TrustForwardedHeaders`               | API         | Only when reachable solely via the proxy               |
| `Api__UseHttpsRedirection`                          | API         | When the API terminates TLS itself                     |
| `VITE_API_BASE_URL`                                 | web build   | Empty = same origin                                    |
| `EXPO_PUBLIC_API_BASE_URL`                          | mobile      | API URL reachable from the device                      |

## Account emails locally

`docker compose up` starts Mailpit; open http://localhost:8025 to read confirmation and
password-reset emails. When running the API with `dotnet run` (Development, SMTP `localhost:1025`),
start only the mailbox with `docker compose up -d mailpit`.

## Design tokens

Edit `packages/design-tokens/src/tokens.ts`, then `pnpm tokens:generate`. A test fails if the
generated CSS is stale or a contrast pair drops below WCAG AA.

## Translations

Add keys to **both** `packages/i18n/locales/en/<feature>.json` and `el/<feature>.json`.
Tests fail on missing keys, empty strings or mismatched `{{placeholders}}`. No user-facing text
in components.

## Building images behind a TLS-intercepting proxy

```bash
docker build --secret id=extra_ca,src=/path/to/corporate-ca.crt \
  --build-arg HTTPS_PROXY=$HTTPS_PROXY --network host \
  -f infrastructure/docker/api.Dockerfile -t glucotrack-api .
```

The CA is used only in build stages, never copied into runtime images.

## Deployment (outline)

Images: `api`, `worker`, `web` (nginx). Put a TLS-terminating load balancer in front of `web`;
keep `api` and PostgreSQL on a private network; use a managed PostgreSQL with encryption at rest
and PITR; inject secrets from a secret store; run migrations as a separate step with the owner
role. Detailed runbooks will live in `infrastructure/deployment/`.

## Known limitations

- `dotnet test` prints a harmless `VSTEST_ARTIFACTS_DIRECTORY` notice (SDK-bundled VSTest vs package version).
- Mobile tests log "app mounted a second time" warnings from Expo Router's test renderer; harmless.
- The mobile app has not been run on a physical device or simulator in this environment; only Jest tests and a Metro Android bundle were verified.
- The CI workflow has been written but not yet observed running on GitHub Actions.
