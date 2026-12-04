# DIALOG — Security hardening plan

Prioritized from `VULNERABILITY_REGISTER.md`. Each item is implemented on the `security-audit`
branch with a regression test, and merged only after approval. Nothing here changes live
infrastructure, DNS or paid services.

## Batch A — code fixes (need approval: they change authentication behaviour)

| #   | Fix                                                                                                                          | Findings | Regression test                                                 |
| --- | ---------------------------------------------------------------------------------------------------------------------------- | -------- | --------------------------------------------------------------- |
| A1  | Address-independent limiter on auth endpoints (global anonymous budget) in addition to per-IP                                | SEC-001  | rotating `X-Forwarded-For` still gets 429                       |
| A2  | Per-recipient email cooldown (≤3 account emails / address / hour), identical API answers                                     | SEC-002  | repeated forgot-password sends ≤3 emails, always 202            |
| A3  | Strict limit + lockout counting on password re-confirmation endpoints                                                        | SEC-004  | 6th wrong password → 429/locked                                 |
| A4  | Encrypt the Data Protection key ring at rest when a key-encryption certificate is configured; warn at startup when it is not | SEC-006  | keys stored encrypted; old keys still readable during migration |
| A5  | `AllowedHosts` configurable per deployment (Render + localhost)                                                              | SEC-008  | wrong Host → 400                                                |
| A6  | Cross-user tests for meals, profile, preferences, consents, dashboard                                                        | SEC-011  | tests themselves                                                |
| A7  | Explicit `USER $APP_UID` in Dockerfiles (documentation, no behaviour change)                                                 | SEC-015  | image user unchanged (1654)                                     |

## Batch B — CI / supply chain (free tier, no secrets exposed)

| #   | Change                                                                                                                                    | Findings         |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| B1  | Pin all GitHub Actions to commit SHAs                                                                                                     | SEC-009          |
| B2  | `security.yml`: gitleaks, `dotnet list package --vulnerable`, `pnpm audit --prod`, OSV-Scanner, Trivy image scan; weekly schedule + on PR | SEC-012, SEC-015 |
| B3  | Dependabot for npm, NuGet, GitHub Actions, Docker (weekly, grouped)                                                                       | SEC-012          |
| B4  | CycloneDX SBOM artifact for backend and web                                                                                               | SEC-012          |
| B5  | pnpm override for glob/minimatch after the mobile suite passes                                                                            | SEC-010          |

## Batch C — later / needs a decision from the owner

| #   | Item                                                                                        | Why later                                  |
| --- | ------------------------------------------------------------------------------------------- | ------------------------------------------ |
| C1  | Send account emails off the request path (queue) + constant response time                   | SEC-003; larger change                     |
| C2  | Refresh-token store with single use and reuse detection                                     | SEC-005; when the mobile app ships         |
| C3  | Separate migration step and runtime DB role on the host                                     | SEC-007; Render free has no pre-deploy job |
| C4  | Correlation id in logs and audit; audit retention job                                       | SEC-013                                    |
| C5  | Backup/restore drill on Neon (branch restore)                                               | SEC-014; needs dashboard access            |
| C6  | Remaining documents (GDPR readiness, incident response, production readiness, final report) | after Batch A/B evidence                   |
