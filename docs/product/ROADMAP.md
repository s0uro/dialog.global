# DIALOG — Roadmap

Status legend: ✅ done (meets Definition of Done) · 🟡 partial · ⬜ not started

Phases follow the DIALOG master brief. Each major phase starts only after product-owner approval.

## Phase 0 — Audit and design system ✅

Repository audit (`docs/audit/2026-12-DIALOG-AUDIT.md`), design system
(`docs/design/DESIGN_SYSTEM.md`), tokens incl. text roles, breakpoints, elevation and layout,
branding migration plan (`docs/product/BRANDING_MIGRATION.md`).

## Phase 1 — Application shells 🟡 (awaiting review)

| Item                                                                                                        | Status | Notes                                                       |
| ----------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------- |
| Web shell: sidebar (collapsible), top bar, drawer on < 1024 px                                              | ✅     | Automated tests + responsive checks 320–1440                |
| Web components: Dialog, ConfirmDialog, Tabs, Tooltip, DropdownMenu, Table, Skeleton, ErrorState, PageHeader | ✅     | Charts and DatePicker deferred to Phase 3                   |
| Module pages (honest "planned", phase stated, no data)                                                      | ✅     |                                                             |
| Mobile shell: five tabs, emphasised Add, planned screens, profile                                           | 🟡     | Jest + Metro bundle verified; not run on a device/simulator |
| User-facing rebrand to DIALOG                                                                               | ✅     | Identifiers kept deliberately                               |
| Manual accessibility (VoiceOver, TalkBack, NVDA), device testing                                            | ⬜     | Not possible in the build environment                       |

## Earlier foundation work ✅

Monorepo, ASP.NET Core API (Clean Architecture), Worker host, PostgreSQL + Docker Compose with
least-privilege roles, English/Greek localization, CI workflow (not yet observed running on
GitHub), security foundations, **authentication** (backend + web; mobile sign-in in Phase 2).

## Phase 2 — Profile and preferences ⬜

User profile, diabetes profile, glucose unit preference (mg/dL / mmol/L; conversion logic already
done and tested), personal target ranges, consent records, mobile sign-in.

## Phase 3 — Dashboard and glucose ⬜

Glucose logging, history with filters, charts against personal targets, dashboard, basic
analytics (only with sufficient data), food database and meal logging.

## Phase 4 — Daily management ⬜

Insulin and medication records (never dose calculation), activity, reports (PDF/CSV),
reminders/notifications.

## Phase 5 — Advanced ⬜

AI assistant (with safety controls), food scanner, CGM and health-platform integrations,
doctor sharing, offline mode, dark mode.

## Open decisions and dependencies

Domain (dialog.cy), mobile identifiers, logo and trademark; MDR Rule 11 assessment and DPIA;
hosting region; food database licence; AI provider. See the audit, section 10.
