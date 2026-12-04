# DIALOG — UI/UX Guidelines

> The full, current reference is [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) (tokens, text roles,
> responsive rules, components, states, testing). This page keeps the core rules.

Style: professional clinical. Calm, legible, predictable. No decorative gradients or
attention-seeking animation.

## Tokens

Single source: `packages/design-tokens/src/tokens.ts` → web CSS variables/Tailwind utilities
(`pnpm tokens:generate`) and the React Native theme (`apps/mobile/src/theme`).

| Token        | Hex     | Use                                                 |
| ------------ | ------- | --------------------------------------------------- |
| navy         | #16324F | Headings, primary buttons, brand                    |
| clinicalBlue | #2878B8 | Focus ring, icons, charts, links on white           |
| teal         | #168C86 | In-range indicators, success icons, charts          |
| background   | #F4F7FA | Page background                                     |
| surface      | #FFFFFF | Cards, inputs                                       |
| text         | #263746 | Body text                                           |
| warning      | #B7791F | Warning icons/borders, above-range indicators       |
| critical     | #B84040 | Errors, below-range indicators, destructive buttons |

### Contrast rule (tested)

Measured against WCAG 2.2 AA:

| Colour        | on white | on background | Text-safe? |
| ------------- | -------- | ------------- | ---------- |
| Clinical Blue | 4.70     | 4.37          | white only |
| Teal          | 4.09     | 3.81          | **no**     |
| Warning       | 3.64     | 3.39          | **no**     |

All three pass 3:1 for icons, borders and chart marks. **For text use the `*Text` variants:**
`clinicalBlueText #1F6FAE`, `tealText #12756F`, `warningText #975A16`, `criticalText #B84040`,
`textMuted #52606D`. `textSecondary #64748B` is allowed on white surfaces only (4.43:1 on the page background fails AA). `packages/design-tokens/src/contrast.test.ts` fails the build if any
documented pair drops below its threshold. Teal must not be used as a white-text button fill.

## Never rely on colour alone

Every status (alert tone, glucose range, badge) pairs colour with **a distinct icon shape and a
text label**: info ⓘ circle, success ✓ circle, warning △ triangle, critical ✕ octagon. Glucose
ranges will show "Low / In range / High" in words alongside colour and position.

## Typography

Inter (self-hosted via `@fontsource-variable/inter`; no third-party font CDN). Scale 12–36 px.
One `h1` per page, sequential headings. **Measurements and statistics use tabular numerals**
(`numeric` utility on web, `theme.numeric` on mobile).

## Components (web: `apps/web/src/components/ui`)

Button (primary/secondary/danger/ghost, loading state), TextField, PasswordField, SelectField,
Checkbox, Card, Alert, Badge, Spinner, Skeleton/LoadingState, EmptyState, ErrorState, Dialog,
ConfirmDialog, DropdownMenu, Tabs, Tooltip, Table, PageHeader, LanguageSwitcher; shell: AppShell,
Sidebar, Topbar. Planned: DatePicker, Toast, chart wrappers (Recharts) with text alternatives.

Rules:

- Targets ≥ 44×44 px. Visible 3 px focus ring on every interactive element.
- Every input has a visible `<label>`; hints and errors are linked via `aria-describedby`;
  errors set `aria-invalid` and are written as instructions ("Enter a value between 10 and 1000 mg/dL").
- Buttons default to `type="button"`.
- Loading → skeleton/spinner with text; empty → `EmptyState` with a next action; error → Alert
  with retry. **Never show sample data as if it were the user's.**
- Respect `prefers-reduced-motion`.
- Units are always shown next to values.

## Accessibility testing

- axe-core runs in web tests on every page in both languages (WCAG 2.0–2.2 A/AA rules).
- Contrast is enforced at token level (jsdom cannot compute colour).
- Manual checks per feature: keyboard-only, screen reader (VoiceOver/TalkBack/NVDA), 200% zoom,
  Greek text expansion (Greek strings are ~20–30% longer — layouts must wrap, not truncate).
