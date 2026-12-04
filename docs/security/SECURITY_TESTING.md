# DIALOG — Security testing

All tests use synthetic data against a local PostgreSQL container (Testcontainers). No live
service was tested.

## Results (2026-12-04, branch `security-audit`)

| Suite                      | Before                                  | After                                     |
| -------------------------- | --------------------------------------- | ----------------------------------------- |
| Architecture               | 6/6                                     | 6/6                                       |
| Unit                       | 96/96                                   | 99/99 (+3 key-ring encryption)            |
| Integration                | 44/44                                   | 52/52 (+6 hardening, +2 cross-user)       |
| JS (web, mobile, packages) | 228 (1 flaky timeout, passes on re-run) | 229/229 incl. web build and mobile bundle |

Account and background-email work (2026-12-04, branch `claude/glucotrack-foundation-setup-oto6bc`):
architecture 6/6, unit 118/118 (+19 profile rules and password rule), integration 68/68
(+15 `AccountProfileTests`, +1 background delivery). The api-client package has 16 tests.

## Security regression tests

| Control                                                                                                                            | Test                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Shared auth budget defeats forged `X-Forwarded-For`                                                                                | `SecurityHardeningTests.Forged_forwarded_addresses_do_not_bypass_the_auth_rate_limit`                                                |
| Shared budget does not affect other endpoints                                                                                      | `Shared_auth_budget_does_not_limit_other_endpoints`                                                                                  |
| Per-recipient email limit, identical answers                                                                                       | `Anonymous_account_emails_are_limited_per_recipient_with_identical_answers`                                                          |
| Password re-confirmation lockout                                                                                                   | `Wrong_password_confirmations_lock_the_account`, `Change_password_with_wrong_current_password_counts_toward_lockout`                 |
| Password re-confirmation rate limit                                                                                                | `Password_confirmations_are_rate_limited_per_user`                                                                                   |
| Key ring encrypted at rest                                                                                                         | `DataProtectionKeyEncryptionTests` (3)                                                                                               |
| Cross-user isolation                                                                                                               | `Users_cannot_see_or_change_each_others_readings`, `…_meals`, `Profile_preferences_consents_and_dashboard_belong_to_the_caller_only` |
| Existing: enumeration, lockout, MFA, token revocation, deletion cascade, headers, no-cache, Swagger off in production, 400 not 500 | `AuthFlowTests`, `FoundationApiTests`, `HealthDataApiTests`                                                                          |

## Not yet done

OWASP ZAP baseline against the local Docker stack; CodeQL; timing measurements for SEC-003.
