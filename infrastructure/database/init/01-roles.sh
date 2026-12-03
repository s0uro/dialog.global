#!/bin/sh
# Runs once, when the PostgreSQL data volume is first initialized.
#
# Least privilege:
#   - POSTGRES_USER (owner)   : owns the schema; used only to run EF Core migrations.
#   - glucotrack_app (runtime): used by the API and Worker; can read/write rows but cannot
#                               change the schema, create objects or drop tables.
set -eu

: "${APP_DB_PASSWORD:?APP_DB_PASSWORD must be set}"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -v DBNAME="$POSTGRES_DB" \
  -v app_password="$APP_DB_PASSWORD" <<'SQL'
CREATE ROLE glucotrack_app LOGIN PASSWORD :'app_password' NOSUPERUSER NOCREATEDB NOCREATEROLE;

REVOKE ALL ON DATABASE :"DBNAME" FROM PUBLIC;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

CREATE SCHEMA IF NOT EXISTS glucotrack AUTHORIZATION CURRENT_USER;
GRANT CONNECT ON DATABASE :"DBNAME" TO glucotrack_app;
GRANT USAGE ON SCHEMA glucotrack TO glucotrack_app;

-- Objects created later by migrations (run as the owner) are automatically usable by the app role.
ALTER DEFAULT PRIVILEGES IN SCHEMA glucotrack
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO glucotrack_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA glucotrack
  GRANT USAGE, SELECT ON SEQUENCES TO glucotrack_app;
SQL
