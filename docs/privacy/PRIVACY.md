# GlucoTrack — Privacy Engineering

This is the engineering privacy design. It is **not** the user-facing privacy policy (which must
be drafted with legal counsel) and it is **not** a statement of GDPR or MDR compliance.

## Principles

Privacy by design and by default (GDPR Art. 25): collect the minimum, keep it the shortest time,
share nothing by default, give users control.

- **No sale of data, no health-based advertising, no third-party trackers.** The web app loads no
  third-party scripts, fonts or analytics.
- **Explicit consent** (Art. 9(2)(a)) recorded per purpose and policy version (`consent_records`).
  Optional features (AI assistant, food scanner, sharing, integrations) each require their own opt-in.
- **Data minimization:** diagnosis date optional; "prefer not to say" for diabetes type; AI
  receives only the minimum context needed for a request, scoped to the requesting user.
- **User rights:** free export (CSV/JSON/PDF), rectification (all health data editable),
  erasure (account deletion), withdrawal of consent, access logs for sharing.
- **Sharing** with clinicians/caregivers is explicit, scoped, time-limited, auditable, revocable.
- **Logs** never contain health values, notes, tokens or images.

## Data inventory (planned)

| Category                  | Examples                                       | Basis (to be confirmed by counsel)     | Retention (proposal)                     |
| ------------------------- | ---------------------------------------------- | -------------------------------------- | ---------------------------------------- |
| Account                   | email, password hash                           | contract                               | until deletion                           |
| Profile                   | name, DoB, country, language                   | contract                               | until deletion                           |
| Health (special category) | readings, meals, insulin, medication, activity | explicit consent                       | until deletion by user                   |
| AI conversations          | prompts/responses                              | explicit consent                       | 30 days, user-deletable                  |
| Food images               | meal photos                                    | explicit consent                       | deleted after analysis unless user saves |
| Security/audit            | login events, IP                               | legitimate interest / legal obligation | 12 months                                |
| Backups                   | all of the above                               | —                                      | rolling 30 days                          |

## Required assessments before launch

1. **DPIA** — very likely required (large-scale processing of health data, possibly vulnerable
   users incl. pregnant users with gestational diabetes; AI). Owner: product + DPO/counsel.
2. **Processor contracts (Art. 28)** for hosting, email, AI provider, crash reporting.
3. **International transfers:** prefer EU hosting; any AI/hosting provider outside the EEA needs a
   transfer mechanism and transfer impact assessment. AI requests must not be used for provider model training.
4. **Medical Device Regulation (EU 2017/745):** record-keeping and display are likely outside MDR,
   but features that interpret data for an individual (pattern analysis, AI explanations,
   alerts) may qualify as medical device software (MDCG 2019-11). A regulatory assessment is
   required **before** shipping Modules 05 (advanced analytics), 11 and 14. Design constraint
   until then: no diagnosis, no dosing, no treatment recommendations.
5. **Age:** decide minimum age / parental consent (Art. 8) — type 1 diabetes is common in children.
6. **DPO** appointment assessment (Art. 37).
