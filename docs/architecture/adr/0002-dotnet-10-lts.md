# ADR-0002: .NET 10 LTS and PostgreSQL 17

**Status:** Accepted · 2026-12-03

**Context.** At initialization, .NET 11 (STS, Nov 2026) and .NET 10 (LTS, supported until
Nov 2028) were both available.

**Decision.** Target `net10.0` with Microsoft packages on the 10.0.x line. `global.json` pins
SDK 10.0.1xx with `latestFeature` roll-forward. PostgreSQL 17 (stable, widely hosted).

**Consequences.** Three years of support. Re-evaluate at .NET 12 LTS (Nov 2027).
