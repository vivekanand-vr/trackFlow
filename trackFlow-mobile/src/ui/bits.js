// Small shared pieces.
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { useTheme } from './theme';
import Button from './Button';
import Icon from './Icon';
import Text from './Text';
import { Sheet } from './Layer';

// A row of mutually exclusive options: [{ value, label?, icon?, accessibilityLabel? }]
export const Segmented = ({ options, value, onChange, label, stretch, style }) => {
  const { c, dark } = useTheme();
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={[styles.segments, { backgroundColor: c.sunken }, style]}>
      {options.map(option => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => { if (!active) onChange(option.value); }}
            accessibilityRole="tab"
            accessibilityLabel={option.accessibilityLabel || option.label}
            accessibilityState={{ selected: active }}
            aria-selected={active}
            style={[
              styles.segment, stretch && styles.flex, !option.label && styles.iconSegment,
              active && [styles.activeSegment, { backgroundColor: dark ? '#3A3A40' : c.card }],
            ]}
          >
            {option.icon && <Icon name={option.icon} size={16} color={active ? c.ink : c.muted} />}
            {option.label && <Text variant="small" weight={600} numberOfLines={1} color={active ? c.ink : c.muted}>{option.label}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
};

// tone: a name from the theme, e.g. 'orange', or { bg, fg, solid }
export const Pill = ({ tone, icon, dot, children, onPress, accessibilityLabel }) => {
  const theme = useTheme();
  const colors = typeof tone === 'string' ? theme.tone(tone) : tone;
  const content = (
    <>
      {dot && <View style={[styles.dot, { backgroundColor: colors.solid }]} />}
      {icon && <Icon name={icon} size={12} color={colors.fg} />}
      <Text variant="caption" weight={600} color={colors.fg} numberOfLines={1} style={styles.shrink}>{children}</Text>
    </>
  );
  if (!onPress) return <View style={[styles.pill, { backgroundColor: colors.bg }]}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.pill, { backgroundColor: colors.bg, opacity: pressed ? 0.6 : 1 }]}
    >
      {content}
    </Pressable>
  );
};

export const StatusBadge = ({ status }) => {
  const { statusTone } = useTheme();
  return <Pill tone={statusTone(status)} dot>{status || 'No status'}</Pill>;
};

export const Card = ({ style, children, dashed }) => {
  const { c } = useTheme();
  return <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }, dashed && styles.dashed, style]}>{children}</View>;
};

export const EmptyState = ({ icon = 'inbox', title, message, children }) => {
  const { c } = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: c.sunken }]}><Icon name={icon} size={22} color={c.muted} /></View>
      <Text variant="heading" style={styles.center}>{title}</Text>
      {!!message && <Text variant="small" color={c.muted} style={[styles.center, styles.emptyMessage]}>{message}</Text>}
      {children && <View style={styles.emptyAction}>{children}</View>}
    </View>
  );
};

// A message in the page. action: { label, onPress }
export const Notice = ({ tone = 'amber', icon = 'alert-triangle', action, onDismiss, children, style }) => {
  const theme = useTheme();
  const colors = theme.tone(tone);
  return (
    <View accessibilityLiveRegion="polite" style={[styles.notice, { backgroundColor: colors.bg }, style]}>
      <Icon name={icon} size={16} color={colors.fg} style={styles.noticeIcon} />
      <Text variant="small" color={colors.fg} style={styles.flex}>{children}</Text>
      {action && (
        <Pressable onPress={action.onPress} hitSlop={10} accessibilityRole="button">
          <Text variant="small" weight={700} color={colors.fg}>{action.label}</Text>
        </Pressable>
      )}
      {onDismiss && (
        <Pressable onPress={onDismiss} hitSlop={10} accessibilityRole="button" accessibilityLabel="Dismiss">
          <Icon name="x" size={16} color={colors.fg} />
        </Pressable>
      )}
    </View>
  );
};

// A tappable row with an icon, used for lists of choices.
export const ActionRow = ({ icon, title, description, onPress, tint, right }) => {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.actionRow, pressed && { backgroundColor: c.sunken }]}>
      <View style={[styles.actionIcon, { backgroundColor: c.sunken }]}><Icon name={icon} size={18} color={tint} /></View>
      <View style={styles.flex}>
        <Text weight={600}>{title}</Text>
        {!!description && <Text variant="small" color={c.muted}>{description}</Text>}
      </View>
      {right !== undefined ? right : <Icon name="chevron-right" size={18} color={c.faint} />}
    </Pressable>
  );
};

// The same row with an on/off switch. The whole row is tappable.
export const ToggleRow = ({ icon, title, description, value, onChange }) => {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityHint={description}
      accessibilityState={{ checked: value }}
      style={styles.actionRow}
    >
      <View style={[styles.actionIcon, { backgroundColor: c.sunken }]}><Icon name={icon} size={18} /></View>
      <View style={styles.flex}>
        <Text weight={600}>{title}</Text>
        <Text variant="small" color={c.muted}>{description}</Text>
      </View>
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
        <Switch value={value} trackColor={{ false: c.border, true: c.primary }} thumbColor={value ? c.onPrimary : c.card} />
      </View>
    </Pressable>
  );
};

export const SectionTitle = ({ children, right, style }) => {
  const { c } = useTheme();
  return (
    <View style={[styles.section, style]}>
      <Text variant="small" weight={600} color={c.muted} accessibilityRole="header" style={styles.flex}>{children}</Text>
      {right}
    </View>
  );
};

// actions: [{ label, onPress, variant }]. Each closes the dialog first.
export const ConfirmSheet = ({ title, children, actions, onClose }) => {
  const { c } = useTheme();
  return (
    <Sheet
      title={title}
      onClose={onClose}
      footer={(close) => (
        <>
          <Button label="Cancel" grow onPress={() => close()} />
          {actions.map(({ label, onPress, variant = 'primary' }) => (
            <Button key={label} label={label} variant={variant} grow onPress={() => close(onPress)} />
          ))}
        </>
      )}
    >
      {typeof children === 'string' ? <Text color={c.body}>{children}</Text> : <View style={styles.confirm}>{children}</View>}
    </Sheet>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  shrink: { flexShrink: 1 },
  center: { textAlign: 'center' },
  segments: { flexDirection: 'row', borderRadius: 12, padding: 3, gap: 2 },
  segment: { height: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 12, borderRadius: 9 },
  iconSegment: { width: 40, paddingHorizontal: 0 },
  activeSegment: { elevation: 1, boxShadow: '0 1px 2px rgba(0,0,0,0.08)' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 24, paddingHorizontal: 9, borderRadius: 12, maxWidth: '100%' },
  dot: { width: 6, height: 6, borderRadius: 3 },
  card: { borderWidth: 1, borderRadius: 18 },
  dashed: { borderStyle: 'dashed' },
  empty: { alignItems: 'center', paddingHorizontal: 24, paddingVertical: 44 },
  emptyIcon: { width: 52, height: 52, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyMessage: { marginTop: 6, maxWidth: 320 },
  emptyAction: { marginTop: 20, alignItems: 'center' },
  notice: { flexDirection: 'row', gap: 10, borderRadius: 14, paddingHorizontal: 13, paddingVertical: 11 },
  noticeIcon: { marginTop: 1 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 10, paddingHorizontal: 10, marginHorizontal: -10, borderRadius: 14 },
  actionIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  section: { flexDirection: 'row', alignItems: 'center', minHeight: 24, marginBottom: 10 },
  confirm: { gap: 10 },
});
