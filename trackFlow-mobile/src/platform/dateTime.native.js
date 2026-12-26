// Android's calendar and clock dialogs. Values are 'YYYY-MM-DD' and 'HH:MM', as in a browser.
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { formatStageWhen } from '../utils/calendar';
import { toLocalISO, toTime } from '../utils/jobs';
import { useTheme } from '../ui/theme';
import Icon from '../ui/Icon';
import Text from '../ui/Text';

const pad = (n) => String(n).padStart(2, '0');

const Picker = ({ icon, text, placeholder, label, onOpen, onClear }) => {
  const { c } = useTheme();
  return (
    <View style={[styles.box, { borderColor: c.border, backgroundColor: c.field }]}>
      <Pressable
        onPress={() => { Keyboard.dismiss(); onOpen(); }}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${text || 'not set'}`}
        style={styles.value}
      >
        <Icon name={icon} size={16} color={c.faint} />
        <Text numberOfLines={1} color={text ? c.ink : c.faint} style={styles.text}>{text || placeholder}</Text>
      </Pressable>
      {!!text && (
        <Pressable onPress={onClear} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Clear ${label}`} style={styles.clear}>
          <Icon name="x" size={16} color={c.faint} />
        </Pressable>
      )}
    </View>
  );
};

export const DateInput = ({ value, onChange, label }) => (
  <Picker
    icon="calendar"
    text={toTime(value) === null ? '' : formatStageWhen({ date: value })}
    placeholder="Pick a date"
    label={label}
    onClear={() => onChange('')}
    onOpen={() => DateTimePickerAndroid.open({
      mode: 'date',
      value: new Date(toTime(value) ?? Date.now()),
      onValueChange: (_, date) => onChange(toLocalISO(date)),
    })}
  />
);

export const TimeInput = ({ value, onChange, label }) => (
  <Picker
    icon="clock"
    text={value}
    placeholder="Time"
    label={label}
    onClear={() => onChange('')}
    onOpen={() => {
      const [hours, minutes] = value ? value.split(':').map(Number) : [10, 0];
      const date = new Date();
      date.setHours(hours, minutes, 0, 0);
      DateTimePickerAndroid.open({
        mode: 'time',
        is24Hour: true,
        value: date,
        onValueChange: (_, picked) => onChange(`${pad(picked.getHours())}:${pad(picked.getMinutes())}`),
      });
    }}
  />
);

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', height: 46, borderWidth: 1, borderRadius: 12 },
  value: { flex: 1, height: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12 },
  text: { flexShrink: 1 },
  clear: { height: '100%', justifyContent: 'center', paddingHorizontal: 10 },
});
