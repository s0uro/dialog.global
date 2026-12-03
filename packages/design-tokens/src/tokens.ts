/**
 * GlucoTrack clinical design tokens — the single source of truth for colour, typography,
 * spacing and shape on web and mobile. The CSS custom properties used by Tailwind are generated
 * from this file (`pnpm tokens:generate`); never edit css/tokens.css by hand.
 *
 * Accessibility: the brand colours Clinical Blue, Teal and Warning do not reach the WCAG 2.2 AA
 * 4.5:1 ratio for normal-size text on every surface. Use the `*Text` variants for text and the
 * brand colours for icons, borders, fills and charts (which need 3:1). Contrast pairs are
 * enforced by tests in contrast.test.ts.
 */
export const palette = {
  navy: '#16324F',
  clinicalBlue: '#2878B8',
  teal: '#168C86',
  background: '#F4F7FA',
  surface: '#FFFFFF',
  text: '#263746',
  warning: '#B7791F',
  critical: '#B84040',
} as const;

export const colors = {
  ...palette,
  /** Text-safe variants (≥ 4.5:1 on surface and background). */
  clinicalBlueText: '#1F6FAE',
  tealText: '#12756F',
  warningText: '#975A16',
  criticalText: '#B84040',
  textMuted: '#52606D',
  /** Hover/pressed states for primary actions. */
  navyHover: '#0F2439',
  clinicalBlueHover: '#1F6FAE',
  /** Neutral UI lines. Borders around inputs must reach 3:1 against the surface. */
  border: '#D5DDE5',
  borderStrong: '#7A8896',
  /** Tinted backgrounds for status messages (always combined with an icon and text). */
  infoSurface: '#E8F1F9',
  successSurface: '#E6F4F3',
  warningSurface: '#FBF3E6',
  criticalSurface: '#F9EAEA',
  focusRing: '#2878B8',
  onPrimary: '#FFFFFF',
} as const;

/**
 * Colours for glucose ranges. Colour is never the only signal: every use must be paired with a
 * text label and/or an icon (see docs/design/UI_UX_GUIDELINES.md).
 */
export const glucoseRangeColors = {
  veryLow: colors.critical,
  low: colors.critical,
  inRange: colors.teal,
  high: colors.warning,
  veryHigh: colors.warning,
} as const;

export const typography = {
  fontFamily: {
    sans: "'Inter Variable', Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  /** Font sizes in rem (web) — mobile multiplies by 16 for points. */
  fontSize: {
    xs: 0.75,
    sm: 0.875,
    base: 1,
    lg: 1.125,
    xl: 1.25,
    '2xl': 1.5,
    '3xl': 1.875,
    '4xl': 2.25,
  },
  fontWeight: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  lineHeight: {
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.625,
  },
} as const;

/** 4-point spacing scale, in px. */
export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

export const radii = {
  sm: 4,
  md: 8,
  lg: 12,
  full: 9999,
} as const;

export const shadows = {
  card: '0 1px 2px rgba(22, 50, 79, 0.06), 0 1px 3px rgba(22, 50, 79, 0.10)',
  overlay: '0 10px 30px rgba(22, 50, 79, 0.18)',
} as const;

/** Minimum touch/click target size in px (WCAG 2.2 SC 2.5.8 requires 24; we use 44). */
export const minTargetSize = 44;

export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
} as const;
