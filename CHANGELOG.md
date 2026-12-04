# Changelog

All notable changes are documented here. Format: [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Added

- Accounts: unique username (sign in with email or username), first and last name, optional
  phone (E.164), date of birth. `GET auth/username-available` and `PUT users/me/profile`.
- Parental consent: below 15 (`Registration:GuardianConsentBelowAge`) the account stays locked
  until a guardian approves by email (`POST auth/guardian-consent`).
- Stronger passwords: common passwords, very simple ones and ones containing the user's own name,
  username or email are rejected.
- `Registration:RequireProfile` makes username, names and date of birth mandatory (off until the
  web form collects them).
- Security docs: GDPR technical readiness, incident response, readiness for real users,
  dependency update review; Neon backup/restore runbook.

### Security

- Account emails are sent in the background, so response times no longer reveal whether an
  email is registered (SEC-003). Emails are unique at database level.
- Dependabot: 3-day cooldown; major .NET, base-image and React/Expo updates are ignored (planned
  upgrades instead).
- Security audit with threat model, authorization matrix and vulnerability register (`docs/security/`).
- Auth endpoints share an address-independent rate budget, so forged `X-Forwarded-For` values no
  longer bypass the limit. At most 3 confirmation/reset emails per address per hour.
- Re-entering the password on a signed-in session (change password, disable MFA, recovery codes,
  delete account) counts toward lockout and is limited per user.
- The Data Protection key ring can be encrypted at rest with a certificate
  (`DataProtection__KeyEncryptionCertificate`); the API warns when it is stored unencrypted.
- CI: actions pinned to commit SHAs; new security workflow (gitleaks, NuGet/npm/OSV audits, Trivy
  image scan, CycloneDX SBOM); Dependabot. Dev-tooling advisories for glob/minimatch fixed.

### Changed

- Deployment simplified to Render + Neon + Brevo with three hand-entered values:
  - `DATABASE_URL` is accepted exactly as Neon shows it (a `postgresql://` URI).
  - Brevo is configured through `BREVO_API_KEY` and `BREVO_SENDER_EMAIL`.
  - Migrations can run at startup (`Database__MigrateOnStartup`) for single-instance demo hosts.
  - The GitHub deploy and keep-awake workflows were removed. See
    `docs/deployment/DEPLOYMENT_GUIDE.md`.

### Added

- The web app can be installed on phones ("Add to Home screen"): manifest, app icons and iOS
  meta tags. There is deliberately no service worker, so health data is never cached offline.
- Email through the Brevo transactional HTTP API, with retries for network errors, 429 and 5xx.
  SMTP is still supported.
- Welcome email after confirmation, and security notifications for password changes and for
  enabling or disabling two-step verification (English and Greek).

### Fixed

- A failed "account deleted" email no longer turns a completed account deletion into an error.

### Performance

- Web: authenticated pages, auth and legal pages are loaded on demand per route; the QR code
  library loads only during authenticator setup; shared packages are marked side-effect free so
  unused validation schemas are dropped. Initial JavaScript: 232 KB → 174 KB gzip.
- Homepage: the hero gradient no longer animates forever and the word entrance animates
  transform/opacity only (no blur filter), so no non-composited animations remain; the
  headline starts animating immediately.
- API: glucose statistics are aggregated in the database instead of loading every reading
  (90-day median 166 ms → 20 ms on 25,920 synthetic readings); the daily summary reads only
  time and value; the dashboard reuses the loaded profile (one query fewer). Results are
  checked against the in-memory formula by an integration test.
- Removed the unused `recharts` dependency.
- Web: a translated error page with a reload button is shown if a page fails to render or its
  code cannot be downloaded (e.g. offline or after a new deployment); no error details shown.

### Added

- Web glucose screen: add, edit and delete readings (mg/dL or mmol/L, decimal comma accepted,
  time, context, note), history with context filter and paging, a chart against the user's
  target band (marker shapes as well as colours), and a summary shown only with at least five
  readings, worded as shares of readings. Unit, target range and time zone can be set from the
  page. English and Greek, axe-checked. The sidebar now lists Glucose as available.
- API client: preferences and glucose endpoints.
- Fix: tables no longer widen the page on small screens (visually hidden header text escaped
  the scroll area).

- Phase 2 backend: health profile (diabetes type, years, insulin/monitor use), glucose unit,
  personal target range and time zone preferences; append-only, audited consent records.
- Phase 3 backend: glucose readings (CRUD, filters, paging), statistics withheld below five
  readings and free of clinical estimates, daily summaries by the user's local day, meal logging
  with items and daily totals, and a dashboard endpoint. All queries are scoped to the signed-in
  user; account deletion cascades to all health data. Migration `AddHealthData`.
- Free hosting preparation: Data Protection keys stored in the database, forwarded-header limit,
  Render blueprint, least-privilege role bootstrap script, deploy and keep-awake workflows.

- Homepage redesign: editorial, scroll-driven story (hero with example dashboard, connected
  timeline, glucose chart with day/week toggle, sticky daily-management showcase, planned AI
  assistant, web + mobile scene, commitments, final call to action), new public header with
  transparent-to-solid behaviour and accessible mobile menu, new footer, honest
  privacy/terms placeholders. Scroll reveals use IntersectionObserver and CSS transforms
  (no new dependencies), respect prefers-reduced-motion and cause no layout shift
  (measured CLS 0). All illustrations are labelled as example data.
- DIALOG Phase 0: repository audit, design system documentation, branding migration plan; tokens
  gain `textSecondary` (white surfaces only — 4.43:1 on the page background, tested),
  `navySubtle`, shared text roles, a 1440 px breakpoint, elevation and layout tokens.
- DIALOG Phase 1 web shell: collapsible sidebar (remembered), top bar with page title, date,
  notifications (honest empty state), language and account menu; navigation drawer below 1024 px;
  skip link; Overview page; honest module pages (Glucose, Nutrition, Insulin & Medication,
  Activity, Reports, AI Assistant) stating their phase with no data or inputs.
- Web components: Dialog (native `<dialog>`), ConfirmDialog, DropdownMenu, Tabs, Tooltip, Table,
  Skeleton/LoadingState, ErrorState, PageHeader. 22 new web tests incl. axe scans of app routes
  in English and Greek.
- DIALOG Phase 1 mobile shell: emphasised Add tab listing quick actions with their phase,
  Home with honest empty state, planned Glucose/Nutrition screens, grouped Profile; components
  AppText, EmptyState, ListRow, Section, PhaseBadge; Button gains danger/ghost and loading.
- Authentication backend (step 5): registration with email confirmation, cookie sign-in (web) and
  access/refresh tokens (mobile), password reset, change password, sign out everywhere, TOTP MFA
  with recovery codes, account deletion, security audit log, stricter auth rate limit.
- Bilingual (en/el) account emails over SMTP; Mailpit in Docker Compose for local development.
- First EF Core migration (`InitialIdentity`) and a one-shot `migrate` service using the schema-owner role.
- 16 auth integration tests against real PostgreSQL (incl. MFA with a real TOTP, lockout, enumeration resistance).
- Web authentication UI (en/el): sign in (with authenticator or recovery code), registration with
  medical-disclaimer acknowledgement, email confirmation, forgot/reset password, protected `/app`
  area, settings (account details, two-step verification with a locally generated QR code and
  recovery codes, change password, sign out everywhere, delete account). Screenshots in
  `docs/screenshots/auth/`.
- 19 web tests for the auth flows (incl. axe scans of sign-in, registration and settings in both
  languages); a browser run against the Docker stack covered register → email → confirm → MFA →
  delete end to end.

### Changed

- The API container uses the `chiseled-extra` image so time-zone data and ICU are present.
- User-facing brand renamed GlucoTrack → DIALOG (web, mobile display name, emails, API title,
  authenticator issuer). Internal identifiers are unchanged; see `docs/product/BRANDING_MIGRATION.md`.
- The public header shows "Sign in" / "Create account" (or "Open GlucoTrack" when signed in);
  on phones only "Sign in", so the header never overflows at 375 px.
- The API client looks up `fetch` per request and treats empty 200/202 bodies as no content.

- All controller endpoints now require authentication unless marked `[AllowAnonymous]`.
- Global rate limit partitions by user when signed in.
- Validation problem field keys are camelCase.
- nginx resolves the API through Docker DNS per request (recreated API containers no longer cause 502s).
- Container connection strings disable GSS encryption probing (no Kerberos in chiseled images).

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
