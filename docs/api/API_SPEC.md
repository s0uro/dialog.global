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
| Rate limiting         | 429 problem details when exceeded (default 120 requests/min per user, or per IP when anonymous).                                                                       |
| Caching               | All API responses `Cache-Control: no-store`.                                                                                                                           |
| Ownership             | Every user-specific query is scoped to the authenticated user server-side. Client-sent user IDs are never trusted.                                                     |

## Implemented endpoints

| Method | Path                  | Auth | Description                                                                      |
| ------ | --------------------- | ---- | -------------------------------------------------------------------------------- |
| GET    | `/health/live`        | none | Process liveness. Body: `Healthy`.                                               |
| GET    | `/health/ready`       | none | Readiness incl. database. 200 `Healthy` / 503 `Unhealthy`. No details disclosed. |
| GET    | `/api/v1/system/info` | none | `{ service, version, apiVersion, serverTimeUtc, supportedLanguages }`            |

### Authentication (`/api/v1/auth`) — stricter rate limit (10 requests/min per client)

Endpoints that take an email address answer identically whether or not an account exists.

| Method | Path                          | Auth | Description                                                                                                                                                                              |
| ------ | ----------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/auth/register`              | none | `{ email, password, displayName?, preferredLanguage: en\|el }` → 202. Sends a confirmation email (or an "already registered" notice).                                                    |
| POST   | `/auth/confirm-email`         | none | `{ userId, code }` from the email link → 204, or 400 `auth.invalid_token`.                                                                                                               |
| POST   | `/auth/resend-confirmation`   | none | `{ email }` → 202.                                                                                                                                                                       |
| POST   | `/auth/login?useCookies=true` | none | `{ email, password, rememberMe?, twoFactorCode?, recoveryCode? }`. Web: sets the session cookie, empty 200. Without `useCookies`: `{ tokenType, accessToken, expiresIn, refreshToken }`. |
| POST   | `/auth/refresh`               | none | `{ refreshToken }` → new token pair, or 401 `auth.invalid_refresh_token`.                                                                                                                |
| POST   | `/auth/logout`                | user | Ends the cookie session → 204.                                                                                                                                                           |
| POST   | `/auth/logout-everywhere`     | user | Invalidates all sessions and refresh tokens → 204.                                                                                                                                       |
| POST   | `/auth/forgot-password`       | none | `{ email }` → 202. Sends a reset link to confirmed accounts.                                                                                                                             |
| POST   | `/auth/reset-password`        | none | `{ email, code, newPassword }` → 204, or 400 `auth.invalid_token` / validation problem.                                                                                                  |

Login failures: 401 `auth.invalid_credentials`, `auth.two_factor_required`, `auth.invalid_two_factor_code`,
`auth.locked_out` (5 failures → 15 min); 403 `auth.email_not_confirmed`.

### Current user (`/api/v1/users/me`)

| Method | Path                           | Auth | Description                                                                                     |
| ------ | ------------------------------ | ---- | ----------------------------------------------------------------------------------------------- |
| GET    | `/users/me`                    | user | `{ id, email, emailConfirmed, displayName, preferredLanguage, twoFactorEnabled, createdAtUtc }` |
| PUT    | `/users/me/password`           | user | `{ currentPassword, newPassword }` → 204; other sessions are signed out.                        |
| DELETE | `/users/me`                    | user | `{ password }` → 204. Permanently deletes the account and owned data.                           |
| GET    | `/users/me/mfa`                | user | `{ enabled, hasAuthenticator, recoveryCodesLeft }`                                              |
| POST   | `/users/me/mfa/authenticator`  | user | Starts setup → `{ sharedKey, authenticatorUri }` (otpauth URI for a QR code); 409 if enabled.   |
| POST   | `/users/me/mfa/enable`         | user | `{ code }` → `{ recoveryCodes: [10] }` (shown once).                                            |
| POST   | `/users/me/mfa/disable`        | user | `{ password }` → 204.                                                                           |
| POST   | `/users/me/mfa/recovery-codes` | user | `{ password }` → new `{ recoveryCodes }`; old codes stop working.                               |

Problem responses carry a machine-readable `code`; validation problems use camelCase field keys
and, for password rules, `identityErrors` (e.g. `PasswordTooShort`).

## Planned endpoints (by module)

| Module                                       | Endpoints                                                                                                                     |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Profile (6)                                  | `GET/PUT /users/me`, `GET/PUT /users/me/health-profile`, `GET/PUT /users/me/glucose-targets`, `GET/PUT /users/me/preferences` |
| Glucose (7)                                  | `GET/POST /glucose/readings`, `PUT/DELETE /glucose/readings/{id}`, `GET /glucose/analytics`                                   |
| Dashboard (8)                                | `GET /dashboard`                                                                                                              |
| Nutrition, insulin, medication, activity (9) | `/meals`, `/foods`, `/insulin/logs`, `/medications`, `/activity`                                                              |
| AI (10)                                      | `POST /ai/chat`, `POST /food/analyze`                                                                                         |
| Reports, devices, sharing                    | `/reports`, `/reports/export`, `/devices`, `/sharing`                                                                         |

## Client types

`packages/shared-types` mirrors the contract by hand for now. Once more endpoints exist, types
will be generated from `/openapi/v1.json` (e.g. `openapi-typescript`) and checked in CI for drift.
