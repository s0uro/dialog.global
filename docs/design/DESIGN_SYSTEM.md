# DIALOG — Design System

Status: **Phase 0/1** (December 2026). This document describes what is implemented in code. It is
not a compliance statement: automated accessibility checks pass, but no manual screen-reader
(VoiceOver, TalkBack, NVDA) or physical-device testing has been done yet.

Principles: calm, clinical, trustworthy. Information before decoration. Every screen answers
"what is this, what can I do here, is my data safe". **No sample data is ever presented as the
user's**, and no control exists that does nothing.

## 1. Tokens

Single source: `packages/design-tokens/src/tokens.ts`.

- Web: `pnpm tokens:generate` writes `packages/design-tokens/css/tokens.css` (Tailwind 4 `@theme`):
  colour utilities (`bg-navy`, `text-text-secondary`), text roles (`text-h1`), breakpoints, radii,
  shadows. A test fails if the generated CSS is stale.
- Mobile: `apps/mobile/src/theme/theme.ts` derives `theme.colors`, `theme.text[role]`,
  `theme.spacing`, `theme.radii`, `theme.layout` from the same tokens.

### Colour

| Token         | Hex     | Use                                                               |
| ------------- | ------- | ----------------------------------------------------------------- |
| navy          | #16324F | Brand, headings, primary buttons, active navigation               |
| clinicalBlue  | #2878B8 | Focus ring, icons, chart marks (text: `clinicalBlueText` #1F6FAE) |
| teal          | #168C86 | In-range / success icons and marks (text: `tealText` #12756F)     |
| background    | #F4F7FA | Page background                                                   |
| surface       | #FFFFFF | Cards, inputs, sidebar, top bar, dialogs                          |
| text          | #263746 | Primary text                                                      |
| textSecondary | #64748B | Secondary text **on white surfaces only**                         |
| textMuted     | #52606D | Secondary text on the page background                             |
| warning       | #B7791F | Warning icons/borders (text: `warningText` #975A16)               |
| critical      | #B84040 | Errors, destructive buttons, critical icons (also text-safe)      |
| navySubtle    | #E8EEF5 | Active nav item background, planned badges, icon tiles            |

**Contrast (measured, enforced by `contrast.test.ts`):** #64748B is 4.76:1 on white but only
4.43:1 on #F4F7FA, below the 4.5:1 AA threshold for body text. That is why `textSecondary` is
restricted to white surfaces and `textMuted` is used on the page background. Teal, warning and
clinical blue fills are below 4.5:1 for text and are used for icons, borders and marks
(≥ 3:1); text uses their `*Text` variants.

### Typography

Inter variable, self-hosted. Text roles (size rem / line-height / weight), shared web and mobile:

| Role     | Size   | LH   | Weight | Use                                 |
| -------- | ------ | ---- | ------ | ----------------------------------- |
| display  | 2.25   | 1.15 | 700    | Marketing hero only                 |
| h1       | 1.75   | 1.2  | 700    | One per page (PageHeader)           |
| h2       | 1.25   | 1.3  | 600    | Section / card titles, dialogs      |
| h3       | 1.0625 | 1.35 | 600    | Sub-sections, empty-state titles    |
| body     | 1      | 1.5  | 400    | Default                             |
| bodySm   | 0.875  | 1.45 | 400    | Descriptions, helper text           |
| label    | 0.875  | 1.3  | 500    | Form labels, nav items, list rows   |
| caption  | 0.75   | 1.35 | 500    | Badges, timestamps, tab labels      |
| metric   | 2.25   | 1.1  | 700    | Key measurements (tabular numerals) |
| metricSm | 1.5    | 1.15 | 600    | Secondary measurements              |

Measurements always use tabular numerals and show their unit.

### Spacing, radii, elevation, layout

- Spacing: 4-point scale (`spacing[1]` = 4 px … `spacing[16]` = 64 px); layouts use 8-point steps.
- Radii: sm 4, md 8, lg 12, full.
- Elevation (z-index): base 0, sticky 30, drawer 40, overlay 50, toast 60.
- Layout: sidebar 256 px (collapsed 72), top bar 64, content max width 1200, control height 44,
  mobile tab bar 64. Minimum target size 44×44.

## 2. Responsive rules

Breakpoints: sm 640, md 768, lg 1024, xl 1280, 2xl 1440.

| Width    | Web shell                                                                                                                                |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| < 640    | Drawer navigation (menu button), top bar shows title + date; language switcher moves into the account menu header; single-column content |
| 640–1023 | Drawer navigation; language switcher visible in the top bar; 2-column card grids                                                         |
| ≥ 1024   | Persistent sticky sidebar (collapsible to a 72 px icon rail, remembered per browser)                                                     |
| ≥ 1280   | 3-column module grid; content centred at max 1200 px                                                                                     |

Rules: no horizontal page scroll at any width from 320 px (verified with Playwright at 320, 375,
390, 430, 768, 1024, 1280, 1440). Greek strings are 20–30 % longer: text wraps; only the brand name
and user name in tight spots truncate. Wide tables scroll inside a focusable region, never the page.

Mobile: five bottom tabs (Home, Glucose, **Add** — emphasised navy circle, Nutrition, Profile).
Screens respect safe areas (header handles the top inset, tab bar the bottom inset).

## 3. Components

### Web (`apps/web/src/components/ui`)

| Component                                       | Notes                                                                                                                                              |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button                                          | primary / secondary / danger / ghost; sizes; `loading` (busy, blocks repeat)                                                                       |
| TextField, PasswordField, SelectField, Checkbox | Visible label, hint and error linked with `aria-describedby`, `aria-invalid`                                                                       |
| Card, Badge, Alert                              | Alert tones info/success/warning/critical, each with its own icon shape and text                                                                   |
| Dialog                                          | Native `<dialog>`: focus trap, inert background, Escape, focus return. Variants modal / drawer. `data-autofocus` marks the element focused on open |
| ConfirmDialog                                   | Cancel first and focused; `tone="danger"` for destructive actions; pending state                                                                   |
| DropdownMenu                                    | Menu button: arrow keys, Home/End, Escape returns focus, outside click closes                                                                      |
| Tabs                                            | ARIA tabs, roving tabindex, arrows/Home/End                                                                                                        |
| Tooltip                                         | Supplementary only (never the sole label); on hover and focus; Escape dismisses                                                                    |
| Table                                           | Caption, focusable scroll region, numeric columns right-aligned, empty slot                                                                        |
| Skeleton, LoadingState, Spinner                 | Loading with a screen-reader status label                                                                                                          |
| EmptyState, ErrorState                          | Empty explains why and what next; error offers retry                                                                                               |
| PageHeader                                      | Single h1, optional description/actions, sets `document.title`                                                                                     |
| LanguageSwitcher                                | en / el                                                                                                                                            |

Shell (`apps/web/src/components/shell`): `AppShell` (skip link, sidebar/drawer, top bar, main,
footer disclaimer), `Sidebar`, `Topbar`, `navigation.ts` (single list of modules with their
availability phase).

Charts: not implemented yet (Phase 3). Requirements: text alternative/summary table, range
shown by position + label not colour alone, unit on axes, source labelled (manual / CGM).

### Mobile (`apps/mobile/src/components`)

AppText (`variant` = text role; headings announced as headers), Button (primary / secondary /
danger / ghost, loading), Card, StatusMessage, EmptyState, ListRow (pressable only when it does
something), Section, PhaseBadge, Screen.

## 4. States

| State   | Web                         | Mobile                      | Rule                                                    |
| ------- | --------------------------- | --------------------------- | ------------------------------------------------------- |
| Loading | Skeleton / LoadingState     | ActivityIndicator in Button | Announced; no layout jump                               |
| Empty   | EmptyState                  | EmptyState                  | Says why and what comes next; no fake data              |
| Error   | ErrorState / Alert critical | StatusMessage critical      | Plain language, retry, no stack traces or health values |
| Success | Alert success               | StatusMessage success       | Confirms what happened                                  |
| Planned | ModulePage + Badge          | PlannedModule + PhaseBadge  | States the phase; no inputs or buttons                  |

## 5. Content and safety

- Never recommend insulin doses or treatment changes; medication and assistant modules carry a
  visible safety note.
- Medical disclaimer in the app footer (web) and on Home/Profile (mobile).
- No health values in URLs, page titles, logs or analytics.
- Copy lives in `packages/i18n/locales/{en,el}`; key parity is tested. Greek copy still needs a
  native clinical review.

## 6. Testing strategy

| Layer                | Tooling                                    | What                                                                |
| -------------------- | ------------------------------------------ | ------------------------------------------------------------------- |
| Tokens               | Vitest                                     | WCAG contrast of every documented pair; generated CSS not stale     |
| Web components       | Vitest + Testing Library + user-event      | Keyboard behaviour (tabs, menu, dialog focus), states               |
| Web pages/shell      | Same + axe-core                            | Navigation, drawer, collapse persistence, sign-out, axe scans en/el |
| Mobile               | Jest + RNTL + expo-router testing library  | Tabs, planned screens have no actions, language switch              |
| Responsive           | Playwright (Chromium) against Docker stack | No horizontal overflow at 320–1440; screenshots                     |
| Manual (outstanding) | —                                          | VoiceOver, TalkBack, NVDA, 200 % zoom, physical devices             |
