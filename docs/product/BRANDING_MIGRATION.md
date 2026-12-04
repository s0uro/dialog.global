# Branding migration: GlucoTrack → DIALOG

The product was built under the working name **GlucoTrack**. The product name is now **DIALOG**
(intended domain `dialog.cy`). Phase 1 changed every **user-facing** occurrence. **Identifiers**
were deliberately left unchanged, because renaming them has side effects that need a decision.

## Changed (display only)

| Where                                                                                   | Now        |
| --------------------------------------------------------------------------------------- | ---------- |
| All en/el UI strings (`packages/i18n/locales`)                                          | "DIALOG"   |
| Web `<title>`, meta description                                                         | DIALOG     |
| Mobile display name (`app.json` → `expo.name`)                                          | DIALOG     |
| Account emails (subjects, bodies, signature) and default sender name (`Email:FromName`) | DIALOG     |
| Authenticator app label (`otpauth://totp/DIALOG:…&issuer=DIALOG`)                       | DIALOG     |
| OpenAPI document and Swagger UI titles, `GET /api/v1/system/info` `service`             | DIALOG API |
| Recovery-code download file heading                                                     | DIALOG     |

Effect on existing users: none in production (there are none). In development, authenticator
entries created before this change keep showing "GlucoTrack" — the codes still work.

## Kept on purpose (identifiers)

| Identifier                                                  | Value                                               | Why it stays / what renaming would do                                                                                                                                                                                             |
| ----------------------------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data Protection application name                            | `GlucoTrack`                                        | Isolates the key ring. Changing it invalidates every session cookie, refresh token and email link. Only change with a planned key migration.                                                                                      |
| Session cookie name                                         | `GlucoTrack.Session`                                | Renaming signs every web user out. Can change at a release boundary.                                                                                                                                                              |
| Authentication scheme name, connection-string name          | `GlucoTrack`                                        | Internal configuration keys (`ConnectionStrings__GlucoTrack`); renaming breaks every deployment's environment variables.                                                                                                          |
| PostgreSQL schema, roles, database                          | `glucotrack`, `glucotrack_app`, `glucotrack_owner`  | Renaming requires a migration and role changes in every environment.                                                                                                                                                              |
| .NET projects/namespaces (`GlucoTrack.*`), solution         | —                                                   | Code organisation only; a mechanical rename is possible later but touches every file.                                                                                                                                             |
| npm packages (`@glucotrack/*`)                              | —                                                   | Private workspace names, never published.                                                                                                                                                                                         |
| Browser/device storage key                                  | `glucotrack.language`                               | Renaming resets users' language choice unless migrated.                                                                                                                                                                           |
| Mobile `slug`, URL `scheme`, iOS bundle ID, Android package | `glucotrack`, `glucotrack`, `app.glucotrack.mobile` | **Decide before the first store submission.** After publishing, the bundle ID/package can never change for that listing; the scheme is used by deep links. Recommended: `cy.dialog.app` once the `dialog.cy` domain is confirmed. |
| Repository, Docker image and Compose project names          | `glucotrack*`                                       | Tooling only.                                                                                                                                                                                                                     |

## Open decisions for the product owner

1. Confirm `dialog.cy` ownership → set `App__PublicWebBaseUrl`, email sender domain (SPF/DKIM/DMARC).
2. Final mobile identifiers (bundle ID, package, scheme) before store submission.
3. Logo and wordmark: the current drop icon is a placeholder; a DIALOG logo is needed.
4. Trademark check for "DIALOG" in the health-software class in target markets.
