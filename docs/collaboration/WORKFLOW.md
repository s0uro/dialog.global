# How Claude (backend) and ChatGPT (frontend) work together

```
 Claude ── branch claude/glucotrack-foundation-setup-oto6bc ──┐
                                                              ├─► Pull Request ─► tests ─► main ─► live site
 ChatGPT ── branch frontend ──────────────────────────────────┘
```

1. **Nobody pushes to `main`.** `main` is the live site (Vercel and Render deploy from it).
2. Claude pushes only to `claude/glucotrack-foundation-setup-oto6bc`: backend, API client,
   infrastructure, CI, and the handoff documents in `docs/collaboration/handoffs/`.
3. ChatGPT pushes only to `frontend`: `apps/web`, `apps/mobile`, `packages/i18n`,
   `packages/design-tokens`, `packages/validation`. The **Scope** check fails if a frontend pull
   request touches anything else.
4. Each branch reaches `main` through a **Pull Request**. GitHub runs all tests on the branch
   combined with the latest `main`. Merge only when every check is green.
5. After one pull request is merged, the other one shows **"Update branch"**: press it, the tests
   run again with both changes together, and merge when green. This is where the two meet.
6. A new backend endpoint comes with a handoff file; the frontend uses only the API client in
   `packages/api-client` (owned by Claude) and the types in `packages/shared-types`.

## Rules to give ChatGPT at the start of every session

- Work only on branch `frontend`; start from the latest `main` (`git pull origin main`).
- Change only `apps/web`, `apps/mobile`, `packages/i18n`, `packages/design-tokens`,
  `packages/validation`. Do not change backend, `packages/api-client`, `packages/shared-types`,
  `.github`, `infrastructure`, `render.yaml`, `vercel.json`.
- Before pushing run: `pnpm format && pnpm typecheck && pnpm lint && pnpm test`.
- English and Greek text for everything; no medical advice; no sample data shown as real.
- Open a Pull Request into `main`; never push to `main`.

## One-time GitHub setting (owner)

Settings → Branches → Add branch ruleset (or "Add rule") for `main`:
require a pull request before merging; require status checks to pass ("Web, mobile & shared
packages", "Backend (.NET)", "Secret scan (gitleaks)", "Frontend scope"); require branches to be
up to date before merging; block force pushes.
