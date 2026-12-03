# Contributing

1. Branch from `main`; keep changes focused on one module or concern.
2. Run `scripts/test-all.sh` before pushing. CI must be green.
3. Follow the [Definition of Done](docs/product/PRODUCT_SPEC.md#definition-of-done-per-feature).
4. Rules that reviews enforce:
   - No user-facing strings in components: add `en` **and** `el` keys.
   - No placeholder or sample data presented as real; use empty states.
   - Every user-data query is scoped to the authenticated user server-side.
   - Preserve original measurement value, unit and source; label estimates.
   - No diagnosis, dosing or treatment recommendations anywhere (UI, API, AI).
   - No secrets, personal data or health values in code, logs, tests fixtures or migrations.
   - Respect layer rules (architecture tests) and the design-token contrast rules.
5. Record significant decisions as ADRs in `docs/architecture/adr/`, update `CHANGELOG.md`.

Commit messages: imperative mood, e.g. `Add glucose reading endpoint`.
