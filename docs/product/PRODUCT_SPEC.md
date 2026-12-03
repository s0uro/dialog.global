# GlucoTrack — Product Specification

**Mission:** "Understand your glucose. Understand your health."

GlucoTrack is a free, bilingual (English/Greek) web and mobile platform that helps people living
with type 1, type 2, gestational and other types of diabetes **record, understand, organize and
share** their own health information.

## Principles

1. **Free:** no subscriptions, no paid essential features, free data export.
2. **Private:** no sale of health data, no health-based advertising, explicit consent.
3. **Safe:** GlucoTrack records and explains. It **never diagnoses, prescribes, calculates insulin
   doses or recommends treatment changes**, and it is not an emergency monitoring system.
4. **Honest data:** source (manual/imported/CGM/AI-estimated) is always preserved and shown;
   spot readings are never presented as continuous CGM data; estimates are labelled as estimates.
5. **Adaptive:** onboarding and tracking adapt to diabetes type and treatment; never assume insulin use or fixed targets.

## Users

| Persona                                   | Needs                                                                            |
| ----------------------------------------- | -------------------------------------------------------------------------------- |
| Adult with type 1 (insulin, often CGM)    | Fast logging, carbs, insulin records, TIR, sharing with endocrinologist          |
| Adult with type 2 (oral meds or diet)     | Simple spot readings, medication reminders, trends, activity                     |
| Pregnant person with gestational diabetes | Strict per-clinic targets, post-meal timing contexts, reports for obstetric team |
| Caregiver / clinician (invited)           | Read-only, scoped, time-limited access                                           |

## Modules

Delivery status is tracked in [ROADMAP.md](ROADMAP.md). Summary of scope:

| #   | Module                     | Key safety/quality constraints                                                                                                                                                               |
| --- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | Authentication             | Established identity framework, MFA, account deletion                                                                                                                                        |
| 02  | User & health profile      | Optional fields, explicit consent, editable                                                                                                                                                  |
| 03  | Dashboard                  | Only real backend data; clear empty states                                                                                                                                                   |
| 04  | Glucose tracking           | Original value+unit+source preserved; tested conversions; contexts (fasting, before/after meal, bedtime, exercise)                                                                           |
| 05  | Glucose analytics          | Configurable targets; documented methods; CGM metrics (TIR/TBR/TAR, CV, GMI) only with sufficient CGM coverage (≥70% of 14 days per international consensus); spot readings labelled as such |
| 06  | Nutrition & food DB        | Licensed data source (candidates: USDA FoodData Central — public domain; Open Food Facts — ODbL, share-alike obligations); consistent, tested aggregation                                    |
| 07  | AI food scanner            | Estimates with uncertainty; user must review; never used for dosing                                                                                                                          |
| 08  | Insulin records            | Records only; no dose calculation or suggestion                                                                                                                                              |
| 09  | Medication                 | Never changes prescriptions automatically; reminders                                                                                                                                         |
| 10  | Activity                   | No causal claims when comparing with glucose                                                                                                                                                 |
| 11  | AI assistant               | Provider abstraction; server-side scoped context retrieval; prompt-injection defences; no diagnosis/dosing; escalation guidance; citations for education                                     |
| 12  | Reports                    | PDF/CSV; distinguish measured/manual/imported/AI-estimated                                                                                                                                   |
| 13  | CGM & health integrations  | Libre, Dexcom, Apple Health, Health Connect — only after verifying official API access, licensing, regions                                                                                   |
| 14  | Notifications              | Reminders with quiet hours; explicitly not emergency alerts                                                                                                                                  |
| 15  | Doctor & caregiver sharing | Explicit, scoped, time-limited, auditable, revocable                                                                                                                                         |

## Definition of Done (per feature)

Functional UI · working backend · database integration · validation · authorization · error
handling · automated tests · English and Greek · desktop and mobile · documentation.
A visual prototype is not a completed feature.

## Open product decisions

- Identity approach (ADR-0005) and transactional email provider.
- Hosting region/provider (EU recommended) and domain (mobile bundle IDs currently `app.glucotrack.mobile`, a placeholder).
- Food database source and licence obligations.
- AI provider and data-processing terms.
- Licence for this repository (currently "all rights reserved", see LICENSE).
- Greek copy review by a native speaker with clinical vocabulary.
