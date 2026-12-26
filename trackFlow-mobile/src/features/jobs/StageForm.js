import { StyleSheet, View } from 'react-native';
import { DateInput, TimeInput } from '../../platform/dateTime';
import Button, { IconButton } from '../../ui/Button';
import { Select } from '../../ui/Field';
import Text from '../../ui/Text';
import { useTheme } from '../../ui/theme';
import { STAGE_STATUSES, STAGE_TYPE_OPTIONS } from './stages';

const NEW_STAGE = { type: '', status: '', date: '', time: '' };

const StageForm = ({ stages, maxStages, onChange }) => {
  const { c, tone } = useTheme();
  const statusOptions = Object.entries(STAGE_STATUSES).map(([value, s]) => ({ value, label: s.label, color: tone(s.tone).solid }));
  const set = (index, field, value) => onChange(stages.map((stage, i) => (i === index ? { ...stage, [field]: value } : stage)));

  return (
    <View style={styles.list}>
      {stages.map((stage, index) => {
        const name = `Stage ${index + 1}`;
        return (
          <View key={index} style={[styles.stage, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.head}>
              <Text variant="small" weight={600} color={c.muted} style={styles.flex}>{name}</Text>
              <IconButton icon="trash-2" size={16} label={`Remove ${name.toLowerCase()}`} onPress={() => onChange(stages.filter((_, i) => i !== index))} />
            </View>
            <Select label={`${name} type`} placeholder="Stage type" value={stage.type} options={STAGE_TYPE_OPTIONS} onChange={(v) => set(index, 'type', v)} />
            <Select label={`${name} status`} placeholder="Status" value={stage.status} options={statusOptions} onChange={(v) => set(index, 'status', v)} />
            <View style={styles.row}>
              <View style={styles.date}><DateInput label={`${name} date`} value={stage.date} onChange={(v) => set(index, 'date', v)} /></View>
              <View style={styles.flex}><TimeInput label={`${name} time (optional)`} value={stage.time || ''} onChange={(v) => set(index, 'time', v)} /></View>
            </View>
          </View>
        );
      })}
      {stages.length < maxStages && (
        <Button size="sm" icon="plus" label="Add stage" style={styles.add} onPress={() => onChange([...stages, NEW_STAGE])} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  list: { gap: 10 },
  stage: { borderWidth: 1, borderRadius: 16, padding: 12, paddingTop: 4, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', marginRight: -6, marginBottom: -4 },
  row: { flexDirection: 'row', gap: 8 },
  date: { flex: 1.5, minWidth: 0 },
  add: { alignSelf: 'flex-start' },
});

export default StageForm;
