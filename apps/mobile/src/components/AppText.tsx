import type { TextRole } from '@glucotrack/design-tokens';
import type { ReactNode } from 'react';
import { Text, type TextProps } from 'react-native';
import { theme } from '../theme/theme';

const tones = {
  navy: theme.colors.navy,
  default: theme.colors.text,
  /** #64748B: only on white surfaces (cards), never on the page background. */
  secondary: theme.colors.textSecondary,
  /** For secondary text on the page background. */
  muted: theme.colors.textMuted,
} as const;

interface AppTextProps extends TextProps {
  variant?: TextRole;
  tone?: keyof typeof tones;
  children: ReactNode;
}

const headings: TextRole[] = ['display', 'h1', 'h2', 'h3'];

/** Text in one of the shared typography roles. Heading roles are announced as headers. */
export function AppText({ variant = 'body', tone, style, children, ...rest }: AppTextProps) {
  const heading = headings.includes(variant);
  return (
    <Text
      accessibilityRole={heading ? 'header' : undefined}
      style={[theme.text[variant], { color: tones[tone ?? (heading ? 'navy' : 'default')] }, style]}
      {...rest}
    >
      {children}
    </Text>
  );
}
