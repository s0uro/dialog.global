# Changelog

All notable changes are documented here. Format: [Keep a Changelog](https://keepachangelog.com/).

## [0.1.0] — 2026-12-03 — Foundation

### Added

- Monorepo: pnpm workspace (web, mobile, 5 shared packages) and .NET 10 solution
  (API, Application, Domain, Infrastructure, Worker + unit, integration, architecture tests).
- API: URL-segment versioning (`/api/v1`), OpenAPI document per version + Swagger UI
  (Development only by default), RFC 9457 problem details, global exception handler, rate
  limiting, security headers, CORS allow-list, forwarded-headers opt-in, liveness/readiness
  health checks, `GET /api/v1/system/info`.
- Domain: `GlucoseConcentration` value object (preserves recorded value/unit, 18.0156 factor,
  display rounding, plausible range), `MeasurementSource`, `DiabetesType`, UUID v7 entities.
- PostgreSQL 17 via Docker Compose with separate owner (migrations) and runtime roles.
- Docker images: chiseled .NET API/Worker, unprivileged nginx web; read-only containers.
- Web: landing page with honest module status, live service status, 404, language switcher,
  core accessible components (Button, TextField, SelectField, Card, Alert, Badge, Spinner, EmptyState).
- Mobile: Expo Router with Home/Glucose/Add/Nutrition/Profile tabs; live service status;
  persisted language choice.
- Design tokens with generated Tailwind theme and WCAG contrast tests; AA-safe text variants
  for Teal, Warning and Clinical Blue.
- English/Greek translations organized by feature with key-parity tests; locale-aware number,
  glucose and time-zone formatting.
- Shared glucose conversion test vectors used by both .NET and TypeScript tests.
- GitHub Actions CI; documentation set and ADRs 0001–0006.

### Fixed (found during foundation testing)

- Boundary glucose values were rejected after a full-precision unit round trip.
- Worker crashed on the runtime image because Infrastructure referenced ASP.NET Core.
- Duplicate security headers on API responses proxied through nginx.
