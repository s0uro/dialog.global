import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { theme } from '../theme/theme';
import { AppText } from './AppText';

/** A titled group of list rows on a white surface. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="label" tone="muted" accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: theme.spacing[2] },
  title: { paddingHorizontal: theme.spacing[1], textTransform: 'uppercase', letterSpacing: 0.5 },
  body: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radii.lg,
    overflow: 'hidden',
  },
});
