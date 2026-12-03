# GlucoTrack — API Specification

The OpenAPI document is generated from the code and is the authoritative contract:
`/openapi/v1.json`, with Swagger UI at `/swagger` (enabled in Development, or with
`OpenApi__Enabled=true`; **disabled in production by default**).

## Conventions

| Topic                 | Rule                                                                                                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Base path             | `/api/v{major}` — currently `/api/v1`. Unknown versions → 404 problem details. Responses include `api-supported-versions`.                                             |
| Format                | JSON, camelCase properties, enums as camelCase strings (`"mgPerDl"`), nulls omitted.                                                                                   |
| Time                  | ISO 8601 UTC instants (`2026-12-03T10:00:00Z`).                                                                                                                        |
| IDs                   | UUID strings.                                                                                                                                                          |
| Errors                | RFC 9457 `application/problem+json` with `traceId`; validation errors in `errors{field:[…]}`; business-rule errors (422) carry `code` (also a client translation key). |
| Language              | Clients send `Accept-Language` (`en`/`el`).                                                                                                                            |
| Pagination (planned)  | `?page=1&pageSize=50` (max 200) → `{ items, page, pageSize, totalCount }`.                                                                                             |
| Filtering (planned)   | Date ranges as `from`/`to` UTC instants, half-open `[from, to)`.                                                                                                       |
| Idempotency (planned) | `Idempotency-Key` header on POSTs from mobile offline sync.                                                                                                            |
| Rate limiting         | 429 problem details when exceeded (default 120 requests/min per client).                                                                                               |
| Caching               | All API responses `Cache-Control: no-store`.                                                                                                                           |
| Ownership             | Every user-specific query is scoped to the authenticated user server-side. Client-sent user IDs are never trusted.                                                     |

## Implemented endpoints

| Method | Path                  | Auth | Description                                                                      |
| ------ | --------------------- | ---- | -------------------------------------------------------------------------------- |
| GET    | `/health/live`        | none | Process liveness. Body: `Healthy`.                                               |
| GET    | `/health/ready`       | none | Readiness incl. database. 200 `Healthy` / 503 `Unhealthy`. No details disclosed. |
| GET    | `/api/v1/system/info` | none | `{ service, version, apiVersion, serverTimeUtc, supportedLanguages }`            |

## Planned endpoints (by module)

| Module                                       | Endpoints                                                                                                                                                                                    |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth (5)                                     | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/verify-email`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/mfa/*`, `DELETE /users/me` |
| Profile (6)                                  | `GET/PUT /users/me`, `GET/PUT /users/me/health-profile`, `GET/PUT /users/me/glucose-targets`, `GET/PUT /users/me/preferences`                                                                |
| Glucose (7)                                  | `GET/POST /glucose/readings`, `PUT/DELETE /glucose/readings/{id}`, `GET /glucose/analytics`                                                                                                  |
| Dashboard (8)                                | `GET /dashboard`                                                                                                                                                                             |
| Nutrition, insulin, medication, activity (9) | `/meals`, `/foods`, `/insulin/logs`, `/medications`, `/activity`                                                                                                                             |
| AI (10)                                      | `POST /ai/chat`, `POST /food/analyze`                                                                                                                                                        |
| Reports, devices, sharing                    | `/reports`, `/reports/export`, `/devices`, `/sharing`                                                                                                                                        |

## Client types

`packages/shared-types` mirrors the contract by hand for now. Once more endpoints exist, types
will be generated from `/openapi/v1.json` (e.g. `openapi-typescript`) and checked in CI for drift.
