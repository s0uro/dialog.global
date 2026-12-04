# DIALOG — Security audit: Phase 1 inventory and baseline

Date: 2026-12-04. Branch/worktree: `security-audit` from `d4fcfd8` (isolated; nothing pushed,
merged or deployed). Auditor: Claude Code. The Codex collaboration runner named in the brief is
**not available** in this environment; the audit was performed independently. No independent
second review has taken place yet.

## Git status at start

Clean working tree on `claude/glucotrack-foundation-setup-oto6bc`, in sync with origin; 31 commits.

## Inventory

- Backend: .NET 10, ASP.NET Core, Clean Architecture (API, Application, Domain, Infrastructure,
  Worker), EF Core + Npgsql, ASP.NET Identity (cookie + opaque bearer tokens, **no JWT**),
  FluentValidation, Brevo HTTP / SMTP email. 7 controllers, 24 routes (+2 health).
- Frontend: React 19 + Vite SPA on Vercel; Expo mobile shell (no data screens).
- Data: Neon PostgreSQL, schema `glucotrack`, 3 migrations; Data Protection keys in DB on Render.
- CI: one workflow (`ci.yml`), `permissions: contents: read`, no secrets used.
- Existing security documentation: `docs/security/SECURITY.md` (controls list) — kept; these new
  documents extend it rather than duplicate it.

## Baseline build and tests (worktree, before any change)

| Check                                         | Result                                                                                                                                      |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `dotnet build -c Release`                     | succeeded, 0 warnings                                                                                                                       |
| Architecture tests                            | 6/6 passed                                                                                                                                  |
| Unit tests                                    | 96/96 passed                                                                                                                                |
| Integration tests (Testcontainers PostgreSQL) | 44/44 passed                                                                                                                                |
| `pnpm typecheck`, `pnpm lint`                 | passed                                                                                                                                      |
| JS tests                                      | 184/185 on the first run; 1 web test timed out under parallel load, passed 3/3 alone and 83/83 on full re-run (flaky, not a security issue) |

## Scans

| Tool (version)                                                       | Target                            | Result                                                                                     |
| -------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------ |
| gitleaks v8 (`git`, `dir`, redacted)                                 | 31 commits + working tree         | no leaks                                                                                   |
| `dotnet list package --vulnerable --include-transitive`              | all projects                      | none                                                                                       |
| `dotnet list package --deprecated`                                   | all projects                      | `xunit` 2.x legacy (tests only)                                                            |
| `pnpm audit` / OSV-Scanner v2                                        | `pnpm-lock.yaml` (1,018 packages) | 6 moderate, all in mobile jest tooling (SEC-010)                                           |
| Semgrep (csharp, typescript, react, docker, github-actions, secrets) | repository                        | 7 mutable action tags (SEC-009); 2 "missing USER" (false positive, image runs as UID 1654) |
| Trivy config                                                         | Dockerfiles, compose              | DS-0002 "no USER" (same false positive)                                                    |
| Trivy image                                                          | locally built API image           | 0 critical, 0 high, 14 medium OS CVEs (SEC-015)                                            |
| CodeQL                                                               | —                                 | not run (needs GitHub code scanning; possible in CI later, free for public repos)          |
| OWASP ZAP                                                            | —                                 | not run yet (planned against local Docker stack only)                                      |

## Results

See `THREAT_MODEL.md`, `AUTHORIZATION_MATRIX.md`, `VULNERABILITY_REGISTER.md` and
`SECURITY_HARDENING_PLAN.md`. Summary: no critical or high vulnerabilities were found; 4 medium
(abuse resistance and key protection), several low and informational items.

## Initial assessment (to be confirmed after remediation and testing)

- Local development: suitable.
- Public demo with synthetic data: suitable, with SEC-001/002 recommended before wider sharing.
- Real patient data: **not suitable** (SEC-006/007, backups, DPA with providers, GDPR gaps,
  no independent assessment).
