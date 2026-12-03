import { Pressable, StyleSheet, Text } from 'react-native';
import { theme } from '../theme/theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  selected?: boolean;
}

export function Button({ label, onPress, variant = 'primary', disabled, selected }: ButtonProps) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, selected: selected ?? undefined }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : styles.secondary,
        pressed && { opacity: 0.85 },
        disabled && { opacity: 0.6 },
      ]}
    >
      <Text style={[styles.label, { color: primary ? theme.colors.onPrimary : theme.colors.navy }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: theme.minTargetSize,
    minWidth: theme.minTargetSize,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: theme.colors.navy },
  secondary: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  label: { fontSize: theme.fontSize.base, fontWeight: '600' },
});
