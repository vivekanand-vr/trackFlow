import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from './theme';
import { Input } from './Field';
import Icon from './Icon';
import Text from './Text';

// Type a value and press Enter (or comma) to add it as a chip. `max` caps the number of chips.
// ref.flush() adds what's still being typed and returns the resulting values, for forms whose
// Save button is pressed while the field has focus.
const ChipsInput = ({ values, onChange, max = Infinity, placeholder, fullPlaceholder, label, ref }) => {
  const { c } = useTheme();
  const [text, setText] = useState('');
  const isFull = values.length >= max;

  const add = (typed = text) => {
    let next = values;
    typed.split(',').map(part => part.trim()).filter(Boolean).forEach(value => {
      if (next.length < max && !next.some(v => v.toLowerCase() === value.toLowerCase())) next = [...next, value];
    });
    setText('');
    if (next !== values) onChange(next);
    return next;
  };
  useImperativeHandle(ref, () => ({ flush: () => add() }));

  // Closing the keyboard counts as being done, like leaving the field.
  const latestAdd = useRef(add);
  useEffect(() => { latestAdd.current = add; });
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidHide', () => latestAdd.current());
    return () => subscription.remove();
  }, []);

  return (
    <View style={styles.wrap}>
      <Input
        value={text}
        onChange={(next) => (next.includes(',') ? add(next) : setText(next))}
        onSubmitEditing={() => add()}
        submitBehavior="submit"
        onKeyPress={(e) => { if (e.nativeEvent.key === 'Backspace' && !text && values.length) onChange(values.slice(0, -1)); }}
        onBlur={() => add()}
        editable={!isFull}
        placeholder={isFull ? fullPlaceholder || `Maximum of ${max}` : placeholder}
        returnKeyType="done"
        autoCapitalize="none"
        label={label}
        style={isFull && { backgroundColor: c.sunken }}
      />
      {values.length > 0 && (
        <View style={styles.chips}>
          {values.map(value => (
            <Pressable
              key={value}
              onPress={() => onChange(values.filter(v => v !== value))}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${value}`}
              style={({ pressed }) => [styles.chip, { backgroundColor: c.sunken, opacity: pressed ? 0.6 : 1 }]}
            >
              <Text variant="small" weight={500} color={c.body} style={styles.chipText}>{value}</Text>
              <Icon name="x" size={13} color={c.faint} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 9, paddingLeft: 10, paddingRight: 8, paddingVertical: 6, maxWidth: '100%' },
  chipText: { flexShrink: 1 },
});

export default ChipsInput;
