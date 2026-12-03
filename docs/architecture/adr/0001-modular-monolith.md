# ADR-0001: Modular monolith with Clean Architecture

**Status:** Accepted · 2026-12-03

**Context.** A small team builds a health platform with many features but modest initial load.
Data correctness and consistency (e.g. a meal and its carbohydrate totals) matter more than
independent scaling.

**Decision.** One ASP.NET Core API and one Worker process, sharing Domain/Application/
Infrastructure assemblies. Modules are folders with explicit interfaces. Dependency rules are
enforced by architecture tests.

**Consequences.** Simple deployment and transactions; one database. If a module later needs
independent scaling (e.g. AI image analysis), it can be extracted along its module boundary.
