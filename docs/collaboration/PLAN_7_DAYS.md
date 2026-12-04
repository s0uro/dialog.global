# DIALOG — 7-day completion plan

Roles: **Claude** = backend (API, database, API client, tests, integration, deployment).
**ChatGPT** = frontend (web screens), via the project owner. Claude writes a handoff for each
screen in `docs/collaboration/handoffs/`; the owner gives it to ChatGPT and returns the code;
Claude reviews it, integrates it, runs all tests and only then merges.

| Day | Backend (Claude)                                                             | Frontend (ChatGPT)                      |
| --- | ---------------------------------------------------------------------------- | --------------------------------------- |
| 1   | API client for dashboard, meals, health profile, consents. Activity log API. | Dashboard (home screen)                 |
| 2   | Medication & insulin **log** (record only, no dose advice)                   | Nutrition (meals)                       |
| 3   | Reports: period summary + CSV export of the user's own data                  | Health profile & consents (Settings)    |
| 4   | "Download my data" export; review of all new endpoints                       | Activity + Medication & insulin screens |
| 5   | Security pass, rate limits, integration tests for new modules                | Reports screen                          |
| 6   | End-to-end check on phone (installed app) and desktop, bug fixes             | Fixes, Greek text review                |
| 7   | Final tests, merge to production, live check                                 | —                                       |

Not in the 7 days (stay marked "planned" in the app): AI assistant, app-store native app,
own domain for email. The installed web app (PWA) covers phones.

Rules for every screen: English and Greek text, accessible (axe clean), no medical advice,
no insulin-dose suggestions, no health data in URLs or logs, synthetic data only in tests.
