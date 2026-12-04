import {
  colors,
  layout,
  minTargetSize,
  radii,
  spacing,
  textRoles,
  typography,
  type TextRole,
} from '@glucotrack/design-tokens';
import type { TextStyle } from 'react-native';

const rem = 16;

/** Text styles for each typography role, shared with the web scale (rem → points). */
const text = Object.fromEntries(
  Object.entries(textRoles).map(([role, { size, lineHeight, weight }]) => [
    role,
    {
      fontSize: size * rem,
      lineHeight: Math.round(size * rem * lineHeight),
      fontWeight: String(weight) as TextStyle['fontWeight'],
    },
  ]),
) as Record<TextRole, TextStyle>;

/** React Native theme derived from the shared design tokens (rem sizes → points). */
export const theme = {
  colors,
  spacing,
  radii,
  layout,
  minTargetSize,
  text,
  fontSize: Object.fromEntries(
    Object.entries(typography.fontSize).map(([key, size]) => [key, size * rem]),
  ) as Record<keyof typeof typography.fontSize, number>,
  /** Tabular figures for measurements and statistics. */
  numeric: { fontVariant: ['tabular-nums' as const] },
} as const;
