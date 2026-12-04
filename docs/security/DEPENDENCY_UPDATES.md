# DIALOG — Dependency update review

Dependabot opens update pull requests weekly ([../../.github/dependabot.yml](../../.github/dependabot.yml)).
None is merged automatically. This page records the review of the open ones.

## Review of 2026-12-04

| PR  | Update                                                       | Checks                | Recommendation     | Why                                                                                                      |
| --- | ------------------------------------------------------------ | --------------------- | ------------------ | -------------------------------------------------------------------------------------------------------- |
| #1  | pnpm/action-setup → 6.1.1                                    | Green                 | Merge              | CI tooling only                                                                                          |
| #3  | actions/setup-node → 7.1.0                                   | Green                 | Merge              | CI tooling only                                                                                          |
| #6  | actions/checkout → 7.0.1                                     | Green                 | Merge              | CI tooling only                                                                                          |
| #7  | actions/setup-dotnet → 6.1.0                                 | Green                 | Merge              | CI tooling only                                                                                          |
| #8  | actions/upload-artifact → 7.0.2                              | Green                 | Merge              | CI tooling only                                                                                          |
| #2  | nginx-unprivileged 1.29 → 1.31 (web image)                   | Green                 | Merge              | Same major line, security fixes                                                                          |
| #9  | Asp.Versioning.OpenApi, Test.Sdk, xunit runner (patch/minor) | Web check red         | Merge after rebase | The red check is an old formatting issue already fixed on `main`; comment `@dependabot rebase` on the PR |
| #14 | Swashbuckle SwaggerUI 10 → 11                                | Green                 | Wait               | Major version of the API docs page; check `/swagger` by hand first                                       |
| #10 | coverlet.collector 6 → 10                                    | Web check red (stale) | Wait               | Test-coverage tool, major jump; rebase and look at coverage output                                       |
| #4  | node 22 → 26 (web build image)                               | Container build red   | Close              | Build fails; stay on Node 22 LTS until a planned upgrade                                                 |
| #5  | .NET SDK 10 → 11 (API/worker build image)                    | Container build red   | Close              | The app targets .NET 10; an SDK major is a planned upgrade                                               |
| #12 | Microsoft.Extensions.* 10 → 11                               | Web check red (stale) | Close              | Must match the .NET 10 runtime                                                                           |
| #13 | Microsoft.Extensions.* 10 → 11                               | Green                 | Close              | Same as #12                                                                                              |

The five GitHub Actions PRs edit the same lines; after merging one, Dependabot rebases the
others by itself (or comment `@dependabot rebase`). Merge one at a time and wait for green.

The config now ignores major versions for .NET packages and base images and for the React/Expo
set, so the closed kinds of PRs do not come back every week. Those move in a planned upgrade.

## Why the npm update job failed (2026-12-04)

Not a configuration error. `apps/mobile` pins `expo-router` 58.0.34, published two days earlier.
The pnpm version Dependabot runs refuses packages younger than its minimum release age
(`ERR_PNPM_NO_MATURE_MATCHING_VERSION`), so every npm update attempt stopped. It clears by itself
once that version is a few days old. The config now has a `cooldown` (3 days, 7 for majors), so
Dependabot itself waits before proposing new releases. The front end should likewise avoid
installing releases younger than a few days.
