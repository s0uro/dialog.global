# Handoff 02 — Registration, sign-in by username, parental consent, profile editing

**For:** front-end developer (branch `frontend`). **From:** backend. **Backend status:** done and
tested on the backend branch; it reaches `main` with the next merged pull request. The typed
client (`packages/api-client`) and types (`packages/shared-types`) are already updated: **use
them, do not edit them** (the scope check rejects changes there from `frontend`). If something
is missing, write it down in the pull request and the backend adds it.

Everything stays in Greek and English through `packages/i18n` (add keys to both `el` and `en`).

## 1. Registration form (`apps/web` register page)

Fields and rules (the API validates the same rules, so mirror them only for nicer messages):

| Field          | `RegisterInput` key | Required now                        | Rule                                                                                        |
| -------------- | ------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------- |
| Email          | `email`             | yes                                 | valid email                                                                                 |
| Password       | `password`          | yes                                 | ≥ 10 characters; see section 4 for server errors                                            |
| Username       | `username`          | show it, make it required in the UI | 3–30 chars, letters/digits/`.`/`_`, starts and ends with letter or digit, no `..`           |
| First name     | `firstName`         | required in UI                      | letters, spaces, `'`, `-`, `.`; max 100                                                     |
| Last name      | `lastName`          | required in UI                      | same                                                                                        |
| Phone          | `phoneNumber`       | **optional**                        | international format, e.g. `+30 690 000 0000` (spaces allowed)                              |
| Date of birth  | `dateOfBirth`       | required in UI                      | `YYYY-MM-DD`, not in the future                                                             |
| Guardian email | `guardianEmail`     | only if age < 15                    | show this field only when the date of birth gives an age under 15; must differ from `email` |
| Language       | `preferredLanguage` | yes                                 | current UI language                                                                         |

- **Username availability:** while typing (debounce ~400 ms, pass an `AbortSignal`), call
  `api.auth.usernameAvailable(username, signal)` → `{ available }`. Show "available" / "taken".
  The final word is the server: on submit a taken username returns a 400 problem with
  `code: "auth.username_taken"` and a field error on `username`.
- **Age under 15:** explain in one sentence that a parent or guardian must approve the account by
  email before first sign-in. After registering, show the same "check your email" screen as
  today, plus "we also emailed your guardian".
- Field errors come back as `problem.errors.<fieldName>` (camelCase), as today.

## 2. Sign-in

- The `email` field of `LoginInput` now accepts **email or username**. Change the label to
  "Email or username" / "Email ή όνομα χρήστη". No other change.
- New error `code: "auth.guardian_consent_required"` (HTTP 403): show "Your guardian has not
  approved this account yet" and a button "Send the email again" that calls
  `api.auth.resendGuardianConsent(email)` (always succeeds; it does not reveal anything).
  This error is only returned after a correct password.

## 3. New page: `/guardian-consent`

The guardian's email links to `<web>/guardian-consent?userId=…&code=…` (same pattern as
`/confirm-email`; copy that page). On load call `api.auth.guardianConsent(userId, code)`:

- success → "Thank you, the account is approved. The child can now sign in."
- error `code: "auth.invalid_token"` → "This link is invalid or expired" (no retry button; the
  child can request a new email from the sign-in page).

Public route (no sign-in), add it next to `confirm-email` in `apps/web/src/app/routes.tsx`.

## 4. Password errors from the server

On register, reset-password and change-password the problem response carries
`identityErrors: string[]`. Map these codes to messages:

| Code                           | Message (en)                                            |
| ------------------------------ | ------------------------------------------------------- |
| `PasswordTooCommon`            | This password is too common. Choose another.            |
| `PasswordContainsPersonalInfo` | Don't use your name, username or email in the password. |
| `PasswordTooSimple`            | Avoid repeated or sequential characters (aaaa, 1234).   |
| `PasswordTooShort`             | Use at least 10 characters.                             |
| anything else                  | show `problem.errors.password` text as is               |

## 5. Settings → Profile

Show username, first name, last name, phone, display name, language from `CurrentUser`
(`api.account.me()` as today). Save with `api.account.updateProfile(input)`; it returns the
updated `CurrentUser` — put it in the React Query cache for the current user. Same rules and
`auth.username_taken` handling as registration. Date of birth is shown read-only (it cannot be
changed after registration).

## 6. Tests to add (Vitest + Testing Library, like the existing auth tests)

1. Register form shows the guardian field only for an age under 15.
2. Username shows "taken" when `usernameAvailable` returns `{ available: false }`.
3. Login with `auth.guardian_consent_required` shows the message and the resend button.
4. `/guardian-consent` success and invalid-token states.
5. Profile save updates the displayed name.

## 7. Done means

- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check` pass.
- Only files under `apps/web/`, `apps/mobile/`, `packages/i18n/` changed.
- Pull request from `frontend` into `main`; all checks green.
- After it is merged, tell the backend: it then switches on "profile required" on the server.
