-- Idempotent database bootstrap for a managed PostgreSQL (e.g. Neon), run as the schema owner
-- before migrations. Mirrors infrastructure/database/init/01-roles.sh (used by Docker Compose).
--
--   owner (the managed database's default role): owns the schema; runs EF Core migrations only.
--   glucotrack_app (runtime): used by the API; reads/writes rows, cannot change the schema.
--
-- Run with: psql "$OWNER_URL" -v ON_ERROR_STOP=1 -v app_password="$APP_DB_PASSWORD" -f this-file
-- The password is passed as a variable at run time and is never stored in this file.

SELECT format('CREATE ROLE glucotrack_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'glucotrack_app') \gexec

-- Keep the runtime password in step with the deployment secret (allows rotation).
ALTER ROLE glucotrack_app WITH LOGIN PASSWORD :'app_password';

SELECT format('REVOKE ALL ON DATABASE %I FROM PUBLIC', current_database()) \gexec
SELECT format('GRANT CONNECT ON DATABASE %I TO glucotrack_app', current_database()) \gexec
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

CREATE SCHEMA IF NOT EXISTS glucotrack AUTHORIZATION CURRENT_USER;
GRANT USAGE ON SCHEMA glucotrack TO glucotrack_app;

-- Existing objects, then objects created later by migrations (run as this owner).
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA glucotrack TO glucotrack_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA glucotrack TO glucotrack_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA glucotrack
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO glucotrack_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA glucotrack
  GRANT USAGE, SELECT ON SEQUENCES TO glucotrack_app;
