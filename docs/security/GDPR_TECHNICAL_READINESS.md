# DIALOG — GDPR technical readiness

> **Status (2026-12-04): technical groundwork only.** This page lists what the code does and
> what is still missing. It is **not** a claim of GDPR compliance and not legal advice. A data
> protection professional must review it, together with a privacy notice, records of
> processing and processor agreements, before any real person's health data is stored. The
> live demo holds synthetic data only.

## 1. What the app stores

Health data is a special category under GDPR Art. 9; it needs explicit consent (Art. 9(2)(a)).

| Data                                         | Where (schema `glucotrack`)        | Category                          | Why                                     |
| -------------------------------------------- | ---------------------------------- | --------------------------------- | --------------------------------------- |
| Email, password hash, MFA secret, lockout    | `users` (ASP.NET Identity)         | Account                           | Sign-in, security                       |
| Username, first/last name, phone (optional)  | `users`                            | Personal data                     | Profile, sign-in by username            |
| Date of birth, guardian email, guardian date | `users`                            | Personal data (age → Art. 8)      | Parental consent below 15 (Greece)      |
| Diabetes type, units, targets                | `health_profiles`                  | **Health data (Art. 9)**          | Show readings in context                |
| Glucose readings, notes                      | `glucose_readings`                 | **Health data (Art. 9)**          | Core feature                            |
| Meals, items, carbohydrates, notes           | `meals`, `meal_items`              | **Health data (Art. 9)**          | Core feature                            |
| Consent history                              | `consent_records`                  | Accountability record (Art. 7(1)) | Prove what was agreed and when          |
| Audit trail (action, time, user id)          | `audit_logs`                       | Security record                   | Detect abuse; no health values recorded |
| Session/token data, Data Protection keys     | `user_tokens`, `data_protection_…` | Technical                         | Keep users signed in                    |

No uploads, no analytics trackers, no AI processing and no advertising SDKs exist in the code
(verified in [THREAT_MODEL.md](THREAT_MODEL.md)).

## 2. Data subject rights: what exists

| Right                        | Status         | How                                                                                                                                                                        |
| ---------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Access (Art. 15)             | Partial        | Every record is readable through the API by its owner. **Missing:** one-click export of everything (planned: data export, 7-day plan).                                     |
| Rectification (Art. 16)      | Yes            | Profile, health profile, readings and meals can be edited (`PUT users/me/profile` and others).                                                                             |
| Erasure (Art. 17)            | Yes            | `DELETE users/me` (password required). Health rows are removed by `ON DELETE CASCADE`. The audit trail keeps a user id without health values (see retention below).        |
| Portability (Art. 20)        | **Missing**    | Needs the machine-readable export (JSON/CSV). Planned.                                                                                                                     |
| Withdraw consent (Art. 7(3)) | Yes            | Consent history is append-only; a withdrawal is a new record (`consents.record`).                                                                                          |
| Children (Art. 8)            | Yes (code)     | Below `Registration:GuardianConsentBelowAge` (15) the account stays locked until the guardian approves by email. Age is self-declared; real age verification is not built. |
| Restriction / objection      | Manual process | No in-app switch; handled by support on request.                                                                                                                           |

## 3. Security of processing (Art. 32): what exists

- TLS everywhere (Render, Vercel and Neon terminate HTTPS; Neon requires `sslmode=require`).
- Passwords: ASP.NET Identity hashing (PBKDF2), plus a strong-password rule that rejects common
  passwords and passwords containing the user's own name, username or email.
- MFA (authenticator app), account lockout, rate limits per IP, per account and per recipient.
- Ownership is always derived from the signed-in user, never from a client-supplied id
  ([AUTHORIZATION_MATRIX.md](AUTHORIZATION_MATRIX.md)); cross-user tests exist.
- Logs never contain health values, emails or tokens (only event kinds and ids).
- Data Protection keys can be encrypted at rest with a certificate (SEC-006; the owner still has
  to set it on Render, see [SECRETS_MANAGEMENT.md](SECRETS_MANAGEMENT.md)).
- **Missing:** field-level encryption of health columns, a tested backup restore
  ([../deployment/BACKUP_RESTORE_RUNBOOK.md](../deployment/BACKUP_RESTORE_RUNBOOK.md)) and an
  external security test.

## 4. Data location and processors

| Processor | Role                     | Region (as configured)      | Agreement needed before real data |
| --------- | ------------------------ | --------------------------- | --------------------------------- |
| Neon      | PostgreSQL database      | AWS eu-central-1, Frankfurt | DPA, check sub-processors         |
| Render    | API hosting              | Frankfurt (as set up)       | DPA                               |
| Vercel    | Static web front end     | Global CDN (no health data) | DPA                               |
| Brevo     | Transactional email      | EU                          | DPA; emails carry no health data  |
| GitHub    | Source code, CI (no PII) | US                          | Not processing user data          |

Regions must be re-checked in each dashboard before launch; this table records what the setup
guide asked for, not an audit of the providers.

## 5. Retention (proposal — needs an owner decision)

| Data                        | Proposal                                                            |
| --------------------------- | ------------------------------------------------------------------- |
| Account and health data     | Until the user deletes the account                                  |
| Unconfirmed accounts        | Delete after 30 days (**not built**: Worker job planned)            |
| Child accounts not approved | Delete after 30 days (**not built**)                                |
| Audit trail                 | 12 months, then delete (**not built**)                              |
| Backups                     | Whatever the Neon plan's history window is; document it once chosen |

## 6. Before real users (legal/organisational, not code)

1. Privacy notice in Greek and English (what, why, how long, rights, contact).
2. Explicit health-data consent text reviewed by a professional; the app already stores consent
   versions.
3. Records of processing activities (Art. 30) and a DPIA (Art. 35): large-scale health data
   almost certainly needs one.
4. Signed DPAs with every processor in section 4.
5. A named contact for data requests and a 30-day response process.
6. Breach notification process: see [INCIDENT_RESPONSE.md](INCIDENT_RESPONSE.md) (72 hours to the
   Hellenic DPA, Art. 33).
