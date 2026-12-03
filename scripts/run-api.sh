#!/usr/bin/env bash
# Runs the API locally (Development) against the docker-compose PostgreSQL, reading the
# runtime role password from .env so no credentials live in appsettings files.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ -f .env ]] || { echo "Run scripts/dev-setup.sh first."; exit 1; }
set -a; source .env; set +a
export ConnectionStrings__GlucoTrack="Host=localhost;Port=${POSTGRES_PORT:-5432};Database=glucotrack;Username=glucotrack_app;Password=${APP_DB_PASSWORD}"
exec dotnet run --project backend/src/GlucoTrack.API --launch-profile http
