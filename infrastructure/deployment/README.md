# Deployment

Demo setup: API on Render, database on Neon, email through Brevo, web on Vercel. Step-by-step
instructions are in [`docs/deployment/DEPLOYMENT_GUIDE.md`](../../docs/deployment/DEPLOYMENT_GUIDE.md).

- `render.yaml`: Render Blueprint. Only three values (`DATABASE_URL`, `BREVO_API_KEY`,
  `BREVO_SENDER_EMAIL`) are entered by hand.
- Local full stack: `docker compose up --build` (root `docker-compose.yml`).
- `infrastructure/database/bootstrap-app-role.sql` creates or updates the least-privileged runtime
  role `glucotrack_app` on an existing database. It is not used by the demo setup (see the guide's
  limits).
