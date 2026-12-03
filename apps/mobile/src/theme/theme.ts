import { colors, minTargetSize, radii, spacing, typography } from '@glucotrack/design-tokens';

/** React Native theme derived from the shared design tokens (rem sizes → points). */
export const theme = {
  colors,
  spacing,
  radii,
  minTargetSize,
  fontSize: Object.fromEntries(
    Object.entries(typography.fontSize).map(([key, rem]) => [key, rem * 16]),
  ) as Record<keyof typeof typography.fontSize, number>,
  /** Tabular figures for measurements and statistics. */
  numeric: { fontVariant: ['tabular-nums' as const] },
} as const;
