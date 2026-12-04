import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { theme } from '../theme/theme';
import { AppText } from './AppText';

/** Explains why there is nothing to show yet; never filled with sample data. */
export function EmptyState({
  icon,
  title,
  body,
  children,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  body?: string;
  children?: ReactNode;
}) {
  return (
    <View style={styles.container}>
      <View style={styles.icon}>
        <Ionicons
          name={icon}
          size={24}
          color={theme.colors.navy}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </View>
      <AppText variant="h3">{title}</AppText>
      {body ? (
        <AppText variant="bodySm" tone="secondary" style={styles.body}>
          {body}
        </AppText>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: theme.spacing[2],
    padding: theme.spacing[6],
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderRadius: theme.radii.lg,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.navySubtle,
  },
  body: { textAlign: 'center' },
});
