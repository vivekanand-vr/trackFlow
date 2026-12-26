// Labelled form controls.
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTheme } from './theme';
import { Layer, Sheet, useClose } from './Layer';
import Icon from './Icon';
import Text from './Text';

// Android's text boxes grow with their text by themselves.
export const growOnWeb = Platform.OS === 'web' ? { fieldSizing: 'content', outlineStyle: 'none' } : null;

const Field = ({ label, hint, error, required, style, children }) => {
  const { c } = useTheme();
  return (
    <View style={style}>
      {!!label && (
        <Text variant="small" weight={500} color={c.body} style={styles.label}>
          {label}{required && <Text inherit color={c.faint}> *</Text>}
        </Text>
      )}
      {children}
      {error
        ? <Text variant="caption" color={c.danger} accessibilityLiveRegion="polite" style={styles.hint}>{error}</Text>
        : !!hint && <Text variant="caption" color={c.muted} style={styles.hint}>{hint}</Text>}
    </View>
  );
};

export const Input = ({ value, onChange, multiline, rows = 3, label, invalid, style, onFocus, onBlur, ...props }) => {
  const { c, dark } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      multiline={multiline}
      accessibilityLabel={label}
      placeholderTextColor={c.faint}
      selectionColor={Platform.OS === 'android' ? `${c.ink}40` : undefined}
      cursorColor={c.ink}
      keyboardAppearance={dark ? 'dark' : 'light'}
      onFocus={(e) => { setFocused(true); onFocus?.(e); }}
      onBlur={(e) => { setFocused(false); onBlur?.(e); }}
      {...props}
      style={[
        styles.input,
        growOnWeb,
        { color: c.ink, backgroundColor: c.field, borderColor: invalid ? c.danger : focused ? c.ink : c.border },
        multiline && { height: undefined, minHeight: rows * 22 + 24, paddingVertical: 11, textAlignVertical: 'top' },
        style,
      ]}
    />
  );
};

const OptionRow = ({ option, selected, onPick }) => {
  const { c } = useTheme();
  const close = useClose();
  return (
    <Pressable
      onPress={() => { if (!selected) onPick(option.value); close(); }}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      style={({ pressed }) => [styles.option, (selected || pressed) && { backgroundColor: c.sunken }]}
    >
      {option.color && <View style={[styles.dot, { backgroundColor: option.color }]} />}
      {option.icon && <Icon name={option.icon} size={17} color={c.muted} />}
      <Text weight={selected ? 600 : 400} style={styles.flex}>{option.label}</Text>
      {selected && <Icon name="check" size={18} />}
    </Pressable>
  );
};

// Pick one of options: [{ value, label, icon?, color? }]
export const OptionSheet = ({ title, description, options, value, onPick, onClose }) => (
  <Sheet title={title} description={description} onClose={onClose}>
    <View style={styles.options}>
      {options.map(option => <OptionRow key={option.value} option={option} selected={option.value === value} onPick={onPick} />)}
    </View>
  </Sheet>
);

export const Select = ({ label, value, options, onChange, placeholder, style }) => {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const selected = options.find(option => option.value === value);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label || placeholder || 'not set'}`}
        style={[styles.input, styles.select, { backgroundColor: c.field, borderColor: c.border }, style]}
      >
        {selected?.color && <View style={[styles.dot, { backgroundColor: selected.color }]} />}
        <Text numberOfLines={1} color={selected ? c.ink : c.faint} style={styles.flex}>{selected?.label || placeholder}</Text>
        <Icon name="chevron-down" size={16} color={c.faint} />
      </Pressable>
      {open && (
        <Layer>
          <OptionSheet title={label} options={options} value={value} onPick={onChange} onClose={() => setOpen(false)} />
        </Layer>
      )}
    </>
  );
};

// A text field with common answers to tap, for values that can also be typed freely.
export const SuggestInput = ({ value, onChange, suggestions, ...props }) => {
  const { c } = useTheme();
  return (
    <View style={styles.suggest}>
      <Input value={value} onChange={onChange} {...props} />
      <View style={styles.chips}>
        {suggestions.map(option => {
          const active = option === value;
          return (
            <Pressable
              key={option}
              onPress={() => onChange(option)}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.chip, { borderColor: active ? c.primary : c.border, backgroundColor: active ? c.primary : 'transparent' }]}
            >
              <Text variant="caption" weight={500} color={active ? c.onPrimary : c.body}>{option}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

export const Checkbox = ({ checked, onChange, label }) => {
  const { c } = useTheme();
  return (
    <Pressable onPress={() => onChange(!checked)} accessibilityRole="checkbox" accessibilityState={{ checked }} aria-checked={checked} style={styles.checkRow}>
      <View style={[styles.box, { borderColor: checked ? c.primary : c.faint, backgroundColor: checked ? c.primary : 'transparent' }]}>
        {checked && <Icon name="check" size={14} color={c.onPrimary} />}
      </View>
      <Text style={styles.flex}>{label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  label: { marginBottom: 6 },
  hint: { marginTop: 5 },
  input: {
    height: 46, width: '100%', borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 0,
    fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 21, letterSpacing: -0.1,
  },
  select: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  options: { marginHorizontal: -10, gap: 2 },
  option: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, borderRadius: 12 },
  suggest: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});

export default Field;
