# DIALOG — Demo deployment guide (Render + Neon + Brevo + Vercel)

Free setup for an **online demo with synthetic data only**. Oracle Cloud was evaluated (see
[FREE_BACKEND_ARCHITECTURE.md](FREE_BACKEND_ARCHITECTURE.md)) but could not be used, so the API runs
on Render.

| Part     | Service (free plan)                        | Region                       |
| -------- | ------------------------------------------ | ---------------------------- |
| Web      | Vercel (`vercel.json`)                     | global                       |
| API      | Render web service (`render.yaml`, Docker) | Frankfurt                    |
| Database | Neon PostgreSQL                            | Frankfurt (AWS eu-central-1) |
| Email    | Brevo transactional API                    | EU                           |

## The three values you enter (Render → dialog-api → Environment)

| Key                  | Where it comes from                                              | Looks like                                                                            |
| -------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `DATABASE_URL`       | Neon → project → **Connect** → Connection pooling **off** → copy | `postgresql://neondb_owner:…@ep-….eu-central-1.aws.neon.tech/neondb?sslmode=require…` |
| `BREVO_API_KEY`      | Brevo → **SMTP & API** → **API keys** → Generate a new API key   | `xkeysib-…` (not the `xsmtpsib-` SMTP key)                                            |
| `BREVO_SENDER_EMAIL` | the sender verified in Brevo → Senders                           | your verified address                                                                 |

Paste each value exactly as shown: no quotes, no spaces. Nothing else is needed: no GitHub secrets
and no second database password.

## Steps

1. **Neon:** create a project in AWS Europe Central 1 (Frankfurt) and copy the connection string
   with pooling off.
2. **Brevo:** verify a sender, then generate an **API key**.
3. **Render:** go to New → **Blueprint**, pick the repository and branch `main`. Render reads
   `render.yaml`. Enter the three values above and apply.
4. **Wait for the deploy.** On startup the API creates all tables (migrations run automatically).
   In the logs, look for `Now listening on`. If `DATABASE_URL` is wrong, the deploy fails with a
   clear database error, and nothing else changes.
5. **Check:** `https://<service>.onrender.com/health/ready` should return `Healthy`.
6. **Vercel:** set the `/api` and `/health` rewrites in `vercel.json` to the Render address. Web
   calls then stay same-origin, so the session cookie remains first-party.

## Known limits

- **Cold starts.** Render free services sleep after 15 minutes without traffic. The first request
  afterwards takes up to about a minute. Neon also suspends when idle.
- **Database rights at runtime.** Migrating at startup means the API connects with the Neon owner
  role, which can change the schema. This is acceptable for a synthetic-data demo only. Before any
  real data:
  - switch back to a separate migration step and the least-privileged `glucotrack_app` role
    (`infrastructure/database/bootstrap-app-role.sql`)
  - complete the items in the audit (§4.11)
- **Email volume.** Brevo free allows 300 emails per day.
- **Vercel Hobby** is for non-commercial use only.
- **Backups.** Neon free keeps only a short history window. No other backups are configured.
- **No uptime guarantee.**
