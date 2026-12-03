# ADR-0004: Background job system

**Status:** Proposed · 2026-12-03

**Options.** Quartz.NET (Apache-2.0, ADO.NET job store supports PostgreSQL, clustering, cron);
Hangfire (LGPL core, some features commercial, community PostgreSQL storage); plain
`BackgroundService` (no persistence or scheduling).

**Decision.** Use **Quartz.NET with the PostgreSQL job store** in `GlucoTrack.Worker`. It is not
installed yet: it will be added with the first real job (reminders, retention, or exports), so the
Worker contains no placeholder jobs.
