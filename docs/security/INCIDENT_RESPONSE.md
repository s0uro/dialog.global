# DIALOG — Security incident response plan

> A plan for a small team running the demo. It is untested; run a tabletop exercise (section 6)
> before real users arrive. GDPR deadlines are quoted for orientation, not as legal advice.

## 1. What counts as an incident

- A secret leaked (database URL, Brevo key, Data Protection certificate, GitHub token), e.g. in a
  commit, a chat, a screenshot or a log.
- Someone reads or changes data that is not theirs, or the database is exposed.
- Accounts are taken over (many lockouts, many password resets, unknown logins).
- The site is defaced, or malicious code lands in `main` or in a dependency.
- Emails are abused (mass sending through password reset or sign-up).

## 2. Roles

| Role      | Who                                                               | Does                                                 |
| --------- | ----------------------------------------------------------------- | ---------------------------------------------------- |
| Lead      | Project owner                                                     | Decides, talks to users and the authority, signs off |
| Technical | Backend developer (Claude sessions under the owner's supervision) | Investigates, contains, fixes, writes the timeline   |

Only the owner has the dashboards (Render, Neon, Vercel, Brevo, GitHub settings). Every
containment step that needs a dashboard is the owner's action.

## 3. Steps

### 1. Detect and record (first 15 minutes)

- Open a private note: time found, who found it, what was seen. Keep times in UTC.
- Do **not** paste secrets, health data or user emails into the note, chats or GitHub issues.
- Signals to check: Render logs (EventId 1001 key warning, 429 bursts, 5xx spikes), the
  `audit_logs` table (lockouts, resets, deletions), GitHub security alerts, Brevo sending volume.

### 2. Contain (first hour)

| Situation              | Action (owner, in the dashboard)                                                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Database URL leaked    | Neon → Roles → reset the password → update `DATABASE_URL` on Render → redeploy                                                                 |
| Brevo key leaked       | Brevo → SMTP & API → delete the key → create a new one → update Render                                                                         |
| DP certificate leaked  | Create a new certificate, add it, keep the old one for decryption only, then follow rotation in [SECRETS_MANAGEMENT.md](SECRETS_MANAGEMENT.md) |
| Active attack on API   | Render → suspend the service (the site shows an error; data is safe)                                                                           |
| All sessions suspect   | Remove the Data Protection keys only with a plan: this signs everyone out. Prefer rotating the security stamp of affected users                |
| Bad code on `main`     | Revert through a pull request; Render redeploys from `main`                                                                                    |
| Leaked in a git commit | Rotate first. Rewriting history does not un-leak a public repo                                                                                 |

### 3. Investigate

- Which data, how many users, which time window. Use `audit_logs` and Render logs.
- Health data involved? That decides notification (step 5).
- Keep evidence: export logs before they rotate out of the free plans.

### 4. Fix and recover

- Fix the root cause in a branch, add a regression test, merge through a pull request with green
  checks. Never disable a security control to get green.
- If data was corrupted, restore following
  [../deployment/BACKUP_RESTORE_RUNBOOK.md](../deployment/BACKUP_RESTORE_RUNBOOK.md).

### 5. Notify (GDPR Art. 33 and 34)

- Personal data breach likely to put people at risk: notify the Hellenic Data Protection
  Authority (dpa.gr) **within 72 hours** of becoming aware, even if the facts are incomplete.
- High risk to people (health data exposed counts as high risk in practice): tell the affected
  users without undue delay, in plain language, with what they should do.
- Demo with synthetic data only: no authority notification is needed, but record the incident.

### 6. Learn

- Within a week: a short write-up (timeline, cause, fix, what to change). Add a row to
  [VULNERABILITY_REGISTER.md](VULNERABILITY_REGISTER.md).

## 4. Contacts to fill in before launch

| Who                                    | Contact                       |
| -------------------------------------- | ----------------------------- |
| Owner (lead)                           | _to fill in, kept off GitHub_ |
| Hellenic DPA                           | https://www.dpa.gr            |
| Render / Neon / Brevo / Vercel support | via each dashboard            |

## 5. Security reports from outside

The public route is described in the root [SECURITY.md](../../SECURITY.md) (GitHub private vulnerability
reporting). Acknowledge within 5 working days, as SECURITY.md promises.

## 6. Tabletop exercise (30 minutes, before launch)

Walk through: "a Brevo key was pasted into a public chat at 10:00". Who notices, who rotates,
how long until the new key is live, what is written down. Note what was slow and fix it here.
