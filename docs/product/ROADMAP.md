# GlucoTrack — Roadmap

Status legend: ✅ done (meets Definition of Done) · 🟡 partial · ⬜ not started

## P0 — Foundation (Phase 0/1) — this release (0.1.0)

| Item                                                                                                                                | Status | Notes                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------ |
| Monorepo (pnpm workspace, .NET solution)                                                                                            | ✅     |                                                                                                        |
| Web app setup (React 19, Vite 8, Tailwind 4, Router, Query, i18n)                                                                   | ✅     | Landing + 404 + live service status                                                                    |
| Mobile setup (Expo SDK 58, Expo Router, 5 tabs)                                                                                     | 🟡     | Tabs scaffolded; Home (live status) and Profile (language) functional; others show "not available yet" |
| ASP.NET Core API (Clean Architecture, versioning, OpenAPI/Swagger, problem details, rate limiting, security headers, health checks) | ✅     |                                                                                                        |
| Worker host                                                                                                                         | 🟡     | Hosts infrastructure; no jobs until first feature (ADR-0004)                                           |
| PostgreSQL + Docker Compose (least-privilege roles)                                                                                 | ✅     | No tables yet                                                                                          |
| Design tokens + web component library                                                                                               | 🟡     | Core components done; DatePicker, Table, Modal, Toast, Sidebar pending                                 |
| English/Greek localization                                                                                                          | ✅     | Greek copy needs native clinical review                                                                |
| CI (GitHub Actions)                                                                                                                 | ✅     | Not yet observed running on GitHub                                                                     |
| Security foundations                                                                                                                | 🟡     | See docs/security/SECURITY.md                                                                          |
| Authentication                                                                                                                      | ⬜     | Next phase (step 5)                                                                                    |
| Health profile                                                                                                                      | ⬜     | Step 6                                                                                                 |

## P0 — Core tracking

Dashboard ⬜ · Glucose logging ⬜ · History ⬜ · Unit conversion 🟡 (domain + shared logic done and tested; no persistence/UI yet) · Personal targets ⬜ · Basic analytics ⬜

## P1 — Daily management

Food database ⬜ · Nutrition ⬜ · Insulin logs ⬜ · Medication ⬜ · Activity ⬜ · Reports ⬜ · Notifications ⬜

## P2 — Advanced

AI assistant ⬜ · Food scanner ⬜ · CGM integrations ⬜ · Doctor sharing ⬜ · Advanced analytics ⬜ · External health integrations ⬜

## Development sequence

1. ✅ Inspect repository · 2. ✅ Initialize structure · 3. ✅ Architecture docs · 4. ✅ Database & Docker ·
2. ✅ Authentication (backend + web; mobile sign-in in step 11) · 6. ⬜ Profiles · 7. ⬜ Glucose · 8. ⬜ Dashboard & analytics · 9. ⬜ Nutrition & medication ·
3. ⬜ AI · 11. ⬜ Mobile features · 12. ⬜ Integrations · 13. ⬜ Hardening, testing, deployment

GitHub issues with labels (`frontend`, `backend`, `database`, `mobile`, `AI`, `security`, `testing`,
`documentation`) are to be created from this list once the product owner confirms.
