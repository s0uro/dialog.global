# Deployment

The production backend is being moved to Oracle Cloud Infrastructure (Always Free VM with Docker,
Caddy and self-hosted PostgreSQL). The audit and plan live in [`docs/deployment/`](../../docs/deployment/).

The earlier free setup (Render web service, Neon PostgreSQL, deploy and keep-awake workflows) was
removed from the repository on 2026-12-04. It held no user data.

Until the new deployment exists:

- Web: Vercel builds `apps/web` from `vercel.json` (static site with SPA fallback). It has no API
  behind it yet, so sign-in and data screens show a service-unavailable state.
- Local full stack: `docker compose up --build` (see the root `docker-compose.yml`).

`infrastructure/database/bootstrap-app-role.sql` creates or updates the least-privileged runtime
role `glucotrack_app` on an existing database (for example after a restore). It is idempotent.
