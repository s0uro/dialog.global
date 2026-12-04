import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { theme } from '../theme/theme';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  /** Shows a spinner and blocks repeat presses while an action runs. */
  loading?: boolean;
  selected?: boolean;
}

const variants: Record<Variant, { background: string; border?: string; text: string }> = {
  primary: { background: theme.colors.navy, text: theme.colors.onPrimary },
  secondary: {
    background: theme.colors.surface,
    border: theme.colors.borderStrong,
    text: theme.colors.navy,
  },
  danger: { background: theme.colors.critical, text: theme.colors.onPrimary },
  ghost: { background: 'transparent', text: theme.colors.clinicalBlueText },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading = false,
  selected,
}: ButtonProps) {
  const style = variants[variant];
  const inactive = !!disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading, selected: selected ?? undefined }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: style.background },
        style.border ? { borderWidth: 1, borderColor: style.border } : null,
        pressed && { opacity: 0.85 },
        inactive && { opacity: 0.6 },
      ]}
    >
      {loading ? <ActivityIndicator color={style.text} accessibilityElementsHidden /> : null}
      <Text style={[styles.label, { color: style.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: theme.minTargetSize,
    minWidth: theme.minTargetSize,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing[4],
    flexDirection: 'row',
    gap: theme.spacing[2],
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { ...theme.text.label, fontSize: theme.fontSize.base, fontWeight: '600' },
});
