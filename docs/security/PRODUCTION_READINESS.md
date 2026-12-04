# DIALOG — Readiness for real users

> **Verdict (2026-12-04): demo-ready, not ready for real patients.** The demo runs on free plans
> with synthetic data. The items marked **Blocker** must be done before any real person's health
> data is stored. This is an engineering checklist, not a certification.

## Blockers

| #   | Item                                                                                                                                                                        | Owner                | Status                    |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------- |
| B1  | Legal pack: privacy notice, health-data consent text, DPIA, DPAs ([GDPR_TECHNICAL_READINESS.md](GDPR_TECHNICAL_READINESS.md))                                               | Owner + professional | Not started               |
| B2  | Data export (access/portability) for the user's whole record                                                                                                                | Backend              | Planned (7-day plan)      |
| B3  | Data Protection key ring encrypted on Render (SEC-006)                                                                                                                      | Owner                | Code ready; not set       |
| B4  | Backups: tested restore + daily off-site dump ([BACKUP_RESTORE_RUNBOOK.md](../deployment/BACKUP_RESTORE_RUNBOOK.md))                                                        | Owner                | Runbook written; untested |
| B5  | Origin protection: the API accepts traffic only through the proxy/CDN, so per-IP limits cannot be bypassed (SEC-001)                                                        | Owner                | Mitigated, not fixed      |
| B6  | Paid, always-on hosting (free Render sleeps; free Neon has a short restore window)                                                                                          | Owner (cost)         | Not started               |
| B7  | Least-privilege database role at runtime; migrations run as a separate step                                                                                                 | Backend              | Not started               |
| B8  | External penetration test or independent review                                                                                                                             | Owner (cost)         | Not started               |
| B9  | Medical-device question answered: the app logs data and shows charts only, gives no dosing or treatment advice. Confirm with a regulatory adviser that it stays outside MDR | Owner                | Not started               |

## Should have before launch

| Item                                                                                  | Status                |
| ------------------------------------------------------------------------------------- | --------------------- |
| Retention jobs: delete unconfirmed and unapproved-child accounts after 30 days        | Not built             |
| Error monitoring without health data (e.g. self-hosted or EU provider, scrubbing on)  | Not chosen            |
| Uptime check and alert on 5xx bursts                                                  | Not set               |
| Incident tabletop exercise ([INCIDENT_RESPONSE.md](INCIDENT_RESPONSE.md))             | Not run               |
| Turn on `Registration__RequireProfile=true` once the web form collects the new fields | Waiting for front end |
| Dependabot PRs reviewed weekly; security workflow green                               | In place              |

## Done (verified in code and tests)

- Authentication: cookie + opaque bearer tokens, email confirmation, MFA, lockout, password
  confirmation for sensitive actions, strong-password rule, sign-in by email or username.
- Parental consent below 15: account locked until the guardian approves by email.
- Unique usernames and emails enforced by database indexes, not only by code.
- Rate limits: per IP, global auth budget, per account (password confirmation), per email
  recipient. Account emails are sent in the background so timing does not reveal accounts.
- Ownership checks on every health record; cross-user tests.
- Logs free of health values and secrets; audit trail of security events.
- CI: build, tests, formatting, secret scan (gitleaks), dependency audit, container scan (Trivy),
  SBOM, pinned actions, protected `main` with required checks.
- Containers run as a non-root user.

Latest local test run (2026-12-04): architecture 6/6, unit 118/118, integration 68/68.
