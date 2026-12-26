import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from './theme';
import Icon from './Icon';
import Text from './Text';

const SIZES = {
  sm: { height: 36, paddingHorizontal: 12, gap: 6, borderRadius: 10, icon: 15, text: 'small' },
  md: { height: 46, paddingHorizontal: 16, gap: 8, borderRadius: 13, icon: 17, text: 'body' },
};

// variant: primary | secondary | ghost | danger. tint overrides the icon's colour.
const Button = ({
  label, icon, tint, variant = 'secondary', size = 'md', onPress, disabled, grow, style, accessibilityLabel, accessibilityHint,
}) => {
  const { c } = useTheme();
  const { icon: iconSize, text, ...box } = SIZES[size];
  const [bg, fg, pressed] = {
    primary: [c.primary, c.onPrimary, 0.8],
    secondary: [c.card, c.ink, 0.6],
    ghost: ['transparent', c.body, 0.5],
    danger: [c.danger, c.onDanger, 0.8],
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: Boolean(disabled) }}
      hitSlop={size === 'sm' ? 6 : 0}
      style={({ pressed: isPressed }) => [
        styles.base, box, { backgroundColor: bg },
        variant === 'secondary' && { borderWidth: 1, borderColor: c.border },
        grow && { flexGrow: 1 },
        { opacity: disabled ? 0.4 : isPressed ? pressed : 1 },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={iconSize} color={tint || fg} />}
      {label && <Text variant={text} weight={600} color={fg} numberOfLines={1} style={styles.label}>{label}</Text>}
    </Pressable>
  );
};

export const IconButton = ({ icon, label, onPress, color, size = 18, disabled, active, style }) => {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled), selected: Boolean(active) }}
      hitSlop={4}
      style={({ pressed }) => [styles.icon, (pressed || active) && { backgroundColor: c.sunken }, disabled && { opacity: 0.4 }, style]}
    >
      <Icon name={icon} size={size} color={color || c.muted} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  label: { flexShrink: 1 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});

export default Button;
