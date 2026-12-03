import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme/theme';

export type StatusTone = 'info' | 'success' | 'warning' | 'critical';

const tones: Record<
  StatusTone,
  { icon: ComponentProps<typeof Ionicons>['name']; color: string; background: string }
> = {
  info: {
    icon: 'information-circle-outline',
    color: theme.colors.clinicalBlueText,
    background: theme.colors.infoSurface,
  },
  success: {
    icon: 'checkmark-circle-outline',
    color: theme.colors.tealText,
    background: theme.colors.successSurface,
  },
  warning: {
    icon: 'warning-outline',
    color: theme.colors.warningText,
    background: theme.colors.warningSurface,
  },
  critical: {
    icon: 'close-circle-outline',
    color: theme.colors.criticalText,
    background: theme.colors.criticalSurface,
  },
};

/** Status message with a tone-specific icon and text, so meaning never depends on colour. */
export function StatusMessage({
  tone,
  title,
  children,
}: {
  tone: StatusTone;
  title: string;
  children?: ReactNode;
}) {
  const style = tones[tone];
  return (
    <View
      accessible
      accessibilityRole={tone === 'critical' ? 'alert' : 'summary'}
      style={[
        styles.container,
        { backgroundColor: style.background, borderLeftColor: style.color },
      ]}
    >
      <Ionicons
        name={style.icon}
        size={22}
        color={style.color}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <View style={styles.body}>
        <Text style={styles.title}>{title}</Text>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: theme.spacing[3],
    padding: theme.spacing[3],
    borderRadius: theme.radii.md,
    borderLeftWidth: 4,
  },
  body: { flex: 1, gap: theme.spacing[1] },
  title: { fontWeight: '600', color: theme.colors.text, fontSize: theme.fontSize.base },
});
