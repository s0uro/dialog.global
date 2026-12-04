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
| Pagination            | `?page=1&pageSize=50` (max 100) → `{ items, page, pageSize, totalCount }`.                                                                                             |
| Filtering             | Date ranges as `from`/`to` instants, half-open `[from, to)`.                                                                                                           |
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

### Profile, preferences and consents (`/api/v1/users/me`)

Reading never creates rows: a user without a saved profile receives the defaults
(mg/dL, targets 70–180 mg/dL, time zone `UTC`).

| Method | Path                         | Auth | Description                                                                                                                                                                      |
| ------ | ---------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/users/me/health-profile`   | user | `{ diabetesType?, diagnosisYear?, birthYear?, usesInsulin, usesGlucoseMonitor, updatedAtUtc? }`                                                                                  |
| PUT    | `/users/me/health-profile`   | user | Same shape → 200. 422 `profile.diagnosis_year_invalid` / `profile.birth_year_invalid`.                                                                                           |
| GET    | `/users/me/preferences`      | user | `{ glucoseUnit, targetLow, targetHigh, targetLowMgPerDl, targetHighMgPerDl, timeZone }`; targets in the chosen unit and in mg/dL.                                                |
| PUT    | `/users/me/preferences`      | user | `{ glucoseUnit, targetLow, targetHigh, timeZone }` (targets in `glucoseUnit`, IANA zone) → 200. 400 unknown zone; 422 `profile.target_range_invalid` (54–300 mg/dL, width ≥ 20). |
| GET    | `/users/me/consents`         | user | Latest decision per consent type.                                                                                                                                                |
| GET    | `/users/me/consents/history` | user | Every decision, newest first (append-only).                                                                                                                                      |
| POST   | `/users/me/consents`         | user | `{ type: termsOfService\|privacyPolicy\|healthDataProcessing\|productEmails, version, granted }` → 201. Audited as granted/withdrawn.                                            |

### Glucose readings (`/api/v1/glucose-readings`)

Values are stored as entered plus a canonical mg/dL value (1 mmol/L = 18.0156 mg/dL). Responses
add `displayValue` in the user's unit and `rangeStatus` (`below`/`inRange`/`above`) against the
user's targets. Readings more than 5 minutes in the future are rejected (422
`glucose.measured_in_future`); values outside 10–1000 mg/dL are rejected.

| Method | Path                              | Auth | Description                                                                                                                                                                                                           |
| ------ | --------------------------------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/glucose-readings`               | user | Paged, newest first. Filters: `from`, `to`, `context`, `source`, `page`, `pageSize`.                                                                                                                                  |
| GET    | `/glucose-readings/{id}`          | user | One reading, or 404 (also for other users' readings).                                                                                                                                                                 |
| POST   | `/glucose-readings`               | user | `{ value, unit, measuredAt, context?, note? }` → 201 with `Location`. Source is always `manual`.                                                                                                                      |
| PUT    | `/glucose-readings/{id}`          | user | Same body → 200. The source is not editable.                                                                                                                                                                          |
| DELETE | `/glucose-readings/{id}`          | user | → 204, or 404.                                                                                                                                                                                                        |
| GET    | `/glucose-readings/statistics`    | user | `from`/`to` (default last 14 days, max 90). Average, min, max, sample SD, and percent of **readings** below/in/above range. Withheld (`sufficientData: false`) below 5 readings. No clinical estimates (no eA1c/GMI). |
| GET    | `/glucose-readings/daily-summary` | user | Per local day in the user's time zone: count, average, min, max, in-range count.                                                                                                                                      |

### Meals (`/api/v1/meals`)

| Method | Path                  | Auth | Description                                                                                                                                            |
| ------ | --------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| GET    | `/meals`              | user | Paged, newest first. Filters: `from`, `to`, `page`, `pageSize`.                                                                                        |
| GET    | `/meals/{id}`         | user | One meal or 404.                                                                                                                                       |
| POST   | `/meals`              | user | `{ eatenAt, type, note?, items: [{ name, amountGrams?, carbohydratesGrams, proteinGrams?, fatGrams?, energyKcal? }] }` (1–50 items) → 201.             |
| PUT    | `/meals/{id}`         | user | Same body; items are replaced → 200.                                                                                                                   |
| DELETE | `/meals/{id}`         | user | → 204.                                                                                                                                                 |
| GET    | `/meals/daily-totals` | user | `?date=YYYY-MM-DD` (default today, user's zone): meal count and totals. Protein/fat/energy sum the known values and are omitted when no item has them. |

### Dashboard (`/api/v1/dashboard`)

| Method | Path         | Auth | Description                                                                                                               |
| ------ | ------------ | ---- | ------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/dashboard` | user | `{ unit, targetLow, targetHigh, timeZone, today, latestReading?, todayStatistics, last14DaysStatistics, todayNutrition }` |

## Planned endpoints (by module)

| Module                                  | Endpoints                                                                           |
| --------------------------------------- | ----------------------------------------------------------------------------------- |
| Food database                           | `/foods` (licence decision pending)                                                 |
| Insulin, medication, activity (Phase 4) | `/insulin/logs`, `/medications`, `/activity` — records only, never dose calculation |
| AI (Phase 5)                            | `POST /ai/chat`, `POST /food/analyze`                                               |
| Reports, devices, sharing               | `/reports`, `/reports/export`, `/devices`, `/sharing`                               |

## Client types

`packages/shared-types` mirrors the contract by hand for now. Once more endpoints exist, types
will be generated from `/openapi/v1.json` (e.g. `openapi-typescript`) and checked in CI for drift.
