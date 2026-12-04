# DIALOG — Endpoint authorization matrix

Verified from `backend/src/GlucoTrack.API/Controllers/V1` on 2026-12-04. All controller endpoints
require an authenticated user (`MapControllers().RequireAuthorization()`) unless marked anonymous.
There are no roles, admin endpoints or sharing features. Ownership is always taken from the
validated principal (`HttpCurrentUser`); no endpoint accepts a user id, owner id or role in the body.
Record lookups filter by `UserId == principal AND Id == route id`, so another user's id answers 404.

Data class: **H** = health data, **P** = personal, **S** = authentication secret, **–** = none.

| Method         | Route (`/api/v1/…`)                        | Auth                    | Ownership check       | Data | Rate limit       | Cross-user test         |
| -------------- | ------------------------------------------ | ----------------------- | --------------------- | ---- | ---------------- | ----------------------- |
| POST           | auth/register                              | anonymous               | n/a                   | P,S  | auth (per IP)    | –                       |
| POST           | auth/confirm-email                         | anonymous               | token bound to user   | P    | auth             | –                       |
| POST           | auth/resend-confirmation                   | anonymous               | n/a                   | P    | auth             | –                       |
| POST           | auth/login                                 | anonymous               | n/a                   | S    | auth             | –                       |
| POST           | auth/refresh                               | anonymous               | security stamp        | S    | auth             | –                       |
| POST           | auth/logout                                | user                    | self                  | –    | auth             | –                       |
| POST           | auth/logout-everywhere                     | user                    | self                  | –    | auth             | –                       |
| POST           | auth/forgot-password                       | anonymous               | n/a                   | P    | auth             | –                       |
| POST           | auth/reset-password                        | anonymous               | token bound to user   | S    | auth             | –                       |
| POST           | auth/guardian-consent                      | anonymous (guardian)    | token bound to user   | P    | auth             | AccountProfileTests     |
| POST           | auth/resend-guardian-consent               | anonymous               | n/a (always 202)      | P    | auth             | AccountProfileTests     |
| GET            | auth/username-available                    | anonymous               | n/a                   | –    | auth             | AccountProfileTests     |
| GET            | users/me                                   | user                    | self                  | P    | global           | implicit                |
| PUT            | users/me/profile                           | user                    | self                  | P    | global           | AccountProfileTests     |
| PUT            | users/me/password                          | user + current password | self                  | S    | global ⚠ SEC-004 | implicit                |
| GET            | users/me/mfa                               | user                    | self                  | S    | global           | implicit                |
| POST           | users/me/mfa/authenticator                 | user                    | self                  | S    | global           | implicit                |
| POST           | users/me/mfa/enable                        | user + TOTP             | self                  | S    | global           | implicit                |
| POST           | users/me/mfa/disable                       | user + password         | self                  | S    | global ⚠ SEC-004 | implicit                |
| POST           | users/me/mfa/recovery-codes                | user + password         | self                  | S    | global ⚠ SEC-004 | implicit                |
| DELETE         | users/me                                   | user + password         | self                  | H,P  | global ⚠ SEC-004 | deletion cascade tested |
| GET/PUT        | users/me/health-profile                    | user                    | self (row by user id) | H    | global           | **missing**             |
| GET/PUT        | users/me/preferences                       | user                    | self                  | H    | global           | **missing**             |
| GET            | users/me/consents, consents/history        | user                    | self                  | P    | global           | **missing**             |
| POST           | users/me/consents                          | user                    | self                  | P    | global           | **missing**             |
| GET            | dashboard                                  | user                    | self                  | H    | global           | **missing**             |
| GET/POST       | glucose-readings                           | user                    | list filtered by user | H    | global           | ✅                      |
| GET/PUT/DELETE | glucose-readings/{id}                      | user                    | user id + id          | H    | global           | ✅                      |
| GET            | glucose-readings/statistics, daily-summary | user                    | filtered by user      | H    | global           | ✅ (list)               |
| GET/POST       | meals                                      | user                    | filtered by user      | H    | global           | **missing**             |
| GET/PUT/DELETE | meals/{id}                                 | user                    | user id + id          | H    | global           | **missing**             |
| GET            | meals/daily-totals                         | user                    | filtered by user      | H    | global           | **missing**             |
| GET            | system/info                                | anonymous               | n/a                   | –    | global           | –                       |
| GET            | /health/live, /health/ready                | anonymous               | n/a                   | –    | global           | –                       |

"implicit": the endpoint has no id parameter and can only address the caller's own record.
"global": 120 requests/min per user (per IP when anonymous).
