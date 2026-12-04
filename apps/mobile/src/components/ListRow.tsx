import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { theme } from '../theme/theme';
import { AppText } from './AppText';

interface ListRowProps {
  icon?: ComponentProps<typeof Ionicons>['name'];
  label: string;
  /** Secondary line under the label. */
  detail?: string;
  /** Right-hand content such as a value or a PhaseBadge. */
  trailing?: ReactNode;
  /** Only rows that do something are pressable; others render as plain, non-interactive rows. */
  onPress?: () => void;
  last?: boolean;
}

export function ListRow({ icon, label, detail, trailing, onPress, last }: ListRowProps) {
  const content = (
    <>
      {icon ? (
        <Ionicons
          name={icon}
          size={22}
          color={theme.colors.navy}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      ) : null}
      <View style={styles.text}>
        <AppText variant="label">{label}</AppText>
        {detail ? (
          <AppText variant="caption" tone="secondary">
            {detail}
          </AppText>
        ) : null}
      </View>
      {trailing}
      {onPress ? (
        <Ionicons
          name="chevron-forward"
          size={18}
          color={theme.colors.textSecondary}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      ) : null}
    </>
  );
  const style = [styles.row, !last && styles.divider];
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [style, pressed && { backgroundColor: theme.colors.background }]}
    >
      {content}
    </Pressable>
  ) : (
    <View accessible style={style}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: theme.minTargetSize + theme.spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[3],
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[2],
  },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.border },
  text: { flex: 1, gap: 2 },
});
