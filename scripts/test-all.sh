#!/usr/bin/env bash
# Runs every check that CI runs. Backend integration tests need a running Docker daemon.
set -euo pipefail
cd "$(dirname "$0")/.."
pnpm format:check
pnpm typecheck
pnpm lint
pnpm test
dotnet build backend/GlucoTrack.sln -c Release
dotnet test backend/GlucoTrack.sln -c Release --no-build
