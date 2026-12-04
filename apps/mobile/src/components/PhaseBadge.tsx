import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme/theme';

/** Small text pill stating when a feature arrives, e.g. "Planned · Phase 3". */
export function PhaseBadge({ label, available = false }: { label: string; available?: boolean }) {
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: available ? theme.colors.successSurface : theme.colors.navySubtle },
      ]}
    >
      <Text style={[styles.text, { color: available ? theme.colors.tealText : theme.colors.navy }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: theme.radii.full,
    paddingHorizontal: theme.spacing[2],
    paddingVertical: 2,
  },
  text: theme.text.caption,
});
