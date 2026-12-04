# DIALOG — Repository audit (Phase 0)

Date: 2026-12-03 · Branch audited: `claude/glucotrack-foundation-setup-oto6bc` @ `452ccb2`
(`main` @ `41fa708` is two commits behind: it has the landing page but no authentication).

Everything below was checked in the repository itself; items marked _not verified_ were not
inspected or cannot be tested in this environment.

## 1. Current architecture

| Area            | Implementation (verified)                                                                                                                                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo        | pnpm workspaces (`apps/*`, `packages/*`) with a version catalog; .NET solution under `backend/`.                                                                                                                                                        |
| Web             | React 19.3, TypeScript 6, Vite 8, Tailwind 4 (`@theme` generated from tokens), React Router 7 data router, TanStack Query 5, react-hook-form + zod 4, i18next, lucide-react, Recharts (installed, unused), qrcode. Vitest + Testing Library + axe-core. |
| Mobile          | Expo SDK 58, React Native 0.88, expo-router (tabs), TanStack Query, i18next + expo-localization, expo-sqlite kv-store for preferences. Jest (jest-expo) + RNTL 14.                                                                                      |
| Backend         | ASP.NET Core on .NET 10 LTS, Clean Architecture (Domain / Application / Infrastructure / API / Worker), controllers, API versioning (`/api/v1`), RFC 9457 problem details, FluentValidation, rate limiting, security headers, health checks, OpenAPI.   |
| Database        | PostgreSQL 17, EF Core 10 + Npgsql, snake_case, schema `glucotrack`, UUID v7, one migration (`InitialIdentity`), least-privilege runtime role, separate `migrate` step.                                                                                 |
| Auth            | ASP.NET Core Identity: HttpOnly SameSite=Strict cookie (web), bearer + refresh tokens (mobile, not yet used by the app), email confirmation, password reset, TOTP MFA + recovery codes, lockout, account deletion, audit log.                           |
| Shared packages | `design-tokens` (colours, type scale, spacing, radii, shadows, breakpoints → CSS + RN theme, contrast tests), `shared-types`, `validation` (glucose conversion shared with C#, zod form schemas), `api-client`, `i18n` (en/el, parity tests).           |
| Infra           | Docker Compose (postgres, migrate, mailpit, api, worker, web/nginx), chiseled .NET images, unprivileged nginx, GitHub Actions CI (last run: startup failure on GitHub — Actions likely disabled for the repo), Vercel for the static web build.         |

## 2. Existing functionality (working, tested)

- Public landing page (en/el), responsive, axe-clean.
- Registration, email confirmation, sign-in (incl. MFA), password reset, change password, sign
  out everywhere, delete account — API + web UI, integration-tested against PostgreSQL and run
  end to end in a browser.
- Minimal signed-in web area: top bar with Home and Settings; Home shows only a greeting, an MFA
  prompt and an honest "what's next" note.
- Mobile: tab bar (Home, Glucose, Add, Nutrition, Profile), language switch, API status check.
- Shared glucose unit conversion (mg/dL ↔ mmol/L) with identical C# and TS implementations.

## 3. Missing functionality (verified absent)

- No glucose, nutrition, food database, insulin, medication, activity, reports, notifications or
  AI endpoints, tables or screens. The only user data stored is the account itself.
- No user/health profile, glucose targets, unit preference or consent records (planned Phase 2).
- Mobile has no sign-in; Glucose, Add and Nutrition tabs render the `ComingSoon` placeholder;
  Home shows a development notice; Profile only switches language.
- Web has no sidebar, no module navigation, no dashboard sections, no charts.
- Missing UI primitives: dialog/modal, confirmation dialog, tabs, tooltip, dropdown menu, table,
  skeleton, error state, page header (web); empty state, list rows, section headers, button
  variants beyond primary/secondary (mobile).

## 4. UI/UX problems

1. **Two unrelated web shells.** The public header and the signed-in top bar differ in layout and
   behaviour; the signed-in bar puts navigation in a wrapped row on phones.
2. **No information architecture for the product** — users cannot see what DIALOG will contain
   or where things will live.
3. **Mobile looks like a prototype**: plain stack of cards, no hierarchy, default tab bar with
   a non-emphasised Add action, no section structure in Profile.
4. **Inconsistent type roles** — headings are styled ad hoc per page (`text-2xl`, `text-3xl`)
   instead of named roles; the same on mobile.
5. **Brand**: every user-facing string, the email templates, the authenticator label and the
   mobile display name still say "GlucoTrack".
6. Secondary text colour: the brief's `#64748B` measures **4.76:1 on white but 4.43:1 on the page
   background `#F4F7FA`**, i.e. it fails WCAG AA for body text there. Current `textMuted` is `#52606D`.

## 5. Technical problems

- Design tokens lack semantic typography roles, elevation/z-index, component dimensions and a
  1440 px breakpoint.
- Mobile theme exposes raw scales only; components hard-code font weights.
- Production branding identifiers are mixed with display strings (see the branding plan).
- Vercel serves only the static web app — any signed-in feature fails there until an API is
  hosted (sign-in pages already show "not available right now").
- GitHub Actions CI does not start on GitHub (repository setting; not fixable from code).
- Mobile tests print a Jest "worker failed to exit gracefully" warning (pre-existing timer leak).

## 6. Reusable pieces already available

Web: `Button` (4 variants, loading), `TextField` (hint/error/suffix/adornment), `PasswordField`,
`SelectField`, `Checkbox`, `Card`, `Alert` (icon + text per tone), `Badge`, `Spinner`,
`EmptyState`, `LanguageSwitcher`, `AuthPage`, `useZodForm`, session hooks, route guards.
Mobile: `Screen`, `Card`, `Button`, `StatusMessage`, `ServiceStatus`, i18n and preferences.
Shared: tokens + contrast tests, glucose conversion, zod schemas, API client, translations.

## 7. Files to modify (Phase 0–1)

`packages/design-tokens/src/{tokens,css,contrast.test}.ts`, generated `css/tokens.css`;
`apps/web/src/app/routes.tsx`, `layouts/PublicLayout.tsx`, `styles/index.css`,
`features/account/{AppLayout,HomePage,SettingsPage}.tsx`, `index.html`;
`apps/mobile/app/(tabs)/*`, `app/_layout.tsx`, `src/theme/theme.ts`, `src/components/*`,
`app.json` (display name only); `packages/i18n/locales/{en,el}/*.json`;
backend display strings (email composer, OpenAPI title, authenticator issuer, sender name);
docs (`UI_UX_GUIDELINES.md`, README, ROADMAP, CHANGELOG).

## 8. New files (Phase 0–1)

Web: `components/ui/{Dialog,ConfirmDialog,Tabs,Tooltip,DropdownMenu,Table,Skeleton,ErrorState,PageHeader}.tsx`,
`components/shell/{AppShell,Sidebar,Topbar,navigation}.tsx`, `features/modules/ModulePlaceholder.tsx`,
`features/overview/OverviewPage.tsx`. Mobile: `src/components/{EmptyState,ListRow,SectionHeader,Text}.tsx`,
`src/navigation/quickActions.ts`. Docs: this audit, `docs/design/DESIGN_SYSTEM.md`,
`docs/product/BRANDING_MIGRATION.md`. Translations: `shell` namespace.

## 9. Implementation roadmap

Follows the brief: **Phase 0** (this audit, design system, tokens, branding plan) → **Phase 1**
(web + mobile shells, components, states, user-facing rebrand) → _approval_ → Phase 2
(profile, diabetes profile, units, consent, mobile sign-in) → Phase 3 (dashboard + glucose) →
Phase 4 (nutrition, insulin, medication, activity, reports, notifications) → Phase 5 (AI,
food scanner, integrations, dark mode, offline, sharing).

Module routes added in Phase 1 lead to honest "planned" pages that state the phase in which the
module arrives and that nothing is recorded — no sample data, no buttons that do nothing.

## 10. Risks and dependencies

- **Regulatory**: glucose analytics, AI summaries and the food scanner move DIALOG closer to
  medical-device software (EU MDR Rule 11). A qualification assessment is needed before Phase 3
  analytics ship publicly; GDPR Art. 9 health data → DPIA required before launch. Not assessed here.
- **Hosting decision** (API, database, email provider, EU data residency) blocks a public beta.
- **Food data licensing** (Phase 4): choose a source with a compatible licence before building.
- **AI provider** (Phase 5): processor agreement, data minimisation, no PHI in prompts beyond need.
- **Identifier migration** (bundle ID, URL scheme, domain) must be decided before store submission.
- Manual assistive-technology testing (VoiceOver, TalkBack, NVDA) and device testing cannot be done
  in this environment and must be scheduled.
