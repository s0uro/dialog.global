# ADR-0006: Monorepo tooling and shared packages

**Status:** Accepted · 2026-12-03

- **pnpm workspaces** with a version **catalog**; `node-linker=hoisted` because Metro (React
  Native) resolves most reliably with a flat `node_modules`.
- Shared packages export **TypeScript source** (no build step); Vite and Metro compile them.
- **React 19.3.0** everywhere (the version Expo SDK 58 pins) so one React copy is installed.
- **TypeScript 6.0**: TypeScript 7 (native compiler) was available but typescript-eslint and the
  Expo toolchain did not yet support it. Revisit when they do.
- React Router 7 (stable, well-known API) rather than the newly released v8.
