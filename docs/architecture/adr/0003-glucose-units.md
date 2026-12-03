# ADR-0003: Glucose storage, conversion and rounding

**Status:** Accepted · 2026-12-03

**Decision.**

1. Every reading stores the **value and unit exactly as recorded** plus its **source**
   (manual, imported, CGM). Nothing is silently converted on write.
2. Conversion factor: **1 mmol/L = 18.0156 mg/dL** (molar mass of glucose 180.156 g/mol).
   Some meters use 18.0 or 18.016; because the recorded unit is preserved, a value is always
   shown exactly as recorded when the display unit matches.
3. Display rounding: mg/dL → 0 decimals, mmol/L → 1 decimal, midpoints **away from zero**.
   TypeScript uses decimal-string rounding to avoid binary floating-point artefacts.
4. Plausible range for one reading: **10–1000 mg/dL** (0.6–55.5 mmol/L), checked on the mg/dL
   equivalent rounded to 6 decimals (so full-precision round trips at the boundary are accepted
   — a bug found by tests during foundation work).
5. Analytics compute on full-precision mg/dL values and round only for display.

**Consequences.** Shared fixture vectors guarantee backend and clients agree. Clinical range
thresholds (TIR 70–180 mg/dL etc.) will be configurable per user and documented with Module 05.
