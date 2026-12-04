# Deployment

Current production setup (free tiers, EU regions):

| Part        | Service                       | Region                       | Notes                                                                                         |
| ----------- | ----------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------- |
| Web (React) | Vercel                        | global edge                  | `vercel.json`; `/api/*` and `/health/*` are rewritten to the API, so cookies stay first-party |
| API (.NET)  | Render web service, free plan | Frankfurt                    | `render.yaml`; sleeps after 15 min idle, kept awake by `.github/workflows/keep-api-awake.yml` |
| Database    | Neon PostgreSQL, free plan    | Frankfurt (AWS eu-central-1) | 0.5 GB; scales to zero when idle                                                              |
| Email       | Brevo SMTP, free plan         | EU                           | 300 emails/day; sender must be verified in Brevo                                              |
| Worker      | not deployed                  | —                            | it has no jobs yet; deploy it with the first background feature                               |

## How a backend release works

`.github/workflows/deploy-backend.yml` runs on every push to `main` that touches the backend:

1. `infrastructure/database/bootstrap-app-role.sql` (idempotent) creates or updates the
   least-privileged runtime role `glucotrack_app` and its grants.
2. EF Core migrations run as the schema owner (`dotnet GlucoTrack.API.dll migrate`).
3. The Render deploy hook builds and starts the new API image (`autoDeploy` is off, so code never
   starts before its migrations).

The API itself connects only as `glucotrack_app`, which cannot change the schema.

## Secrets (never committed)

| Where                      | Name                                             | Value                                                                                                  |
| -------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| GitHub → Actions secrets   | `DATABASE_OWNER_URL`                             | Neon connection URI of the owner role (`postgresql://…?sslmode=require`)                               |
| GitHub → Actions secrets   | `APP_DB_PASSWORD`                                | a long random password for `glucotrack_app`                                                            |
| GitHub → Actions secrets   | `RENDER_DEPLOY_HOOK_URL`                         | Render → service → Settings → Deploy Hook                                                              |
| GitHub → Actions variables | `API_HEALTH_URL`                                 | `https://dialog-api-g2yn.onrender.com/health/live`                                                     |
| Render → Environment       | `ConnectionStrings__GlucoTrack`                  | `Host=<neon host>;Database=neondb;Username=glucotrack_app;Password=<APP_DB_PASSWORD>;SSL Mode=Require` |
| Render → Environment       | `Email__FromAddress`                             | the sender verified in Brevo                                                                           |
| Render → Environment       | `Email__Smtp__Username`, `Email__Smtp__Password` | Brevo → SMTP & API → SMTP login and key                                                                |

Data Protection keys (session cookies, tokens, email links) are stored in PostgreSQL
(`DataProtection__UseDatabase=true`) because the free plan has no persistent disk.

## Known limits of the free setup

- First request after a long idle period can take up to a minute if the keep-awake ping lapsed
  (GitHub pauses scheduled workflows after 60 days without repository activity).
- Neon free: 0.5 GB storage and limited compute hours; no point-in-time recovery beyond its
  short history window. Move to a paid plan before storing data from many real users.
- Review each provider's data processing agreement and the DPIA before onboarding real users
  (special-category health data under GDPR).

## Target for later

Container images from CI, private network for API/Worker/database, managed PostgreSQL with PITR,
secrets from a secret store. See docs/development/DEVELOPMENT.md.
