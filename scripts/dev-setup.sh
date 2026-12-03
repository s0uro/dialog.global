#!/usr/bin/env bash
# Prepares a local development environment:
#   - creates .env with random database passwords (if it does not exist)
#   - installs JavaScript dependencies and restores .NET packages
set -euo pipefail
cd "$(dirname "$0")/.."

random_secret() { head -c 32 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 32; }

if [[ ! -f .env ]]; then
  sed -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(random_secret)|" \
      -e "s|^APP_DB_PASSWORD=.*|APP_DB_PASSWORD=$(random_secret)|" \
      .env.example > .env
  chmod 600 .env
  echo "Created .env with random local passwords."
else
  echo ".env already exists; leaving it unchanged."
fi

command -v pnpm >/dev/null || { echo "pnpm is required (corepack enable)"; exit 1; }
command -v dotnet >/dev/null || { echo ".NET 10 SDK is required"; exit 1; }

pnpm install
dotnet restore backend/GlucoTrack.sln

cat <<'MSG'

Next steps:
  docker compose up -d postgres              # database only
  scripts/run-api.sh                         # API on http://localhost:5080 (Swagger at /swagger)
  pnpm dev:web                               # web on http://localhost:5173
  docker compose up --build                  # or the whole stack on http://localhost:8080
MSG
