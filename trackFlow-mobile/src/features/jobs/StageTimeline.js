import { StyleSheet, View } from 'react-native';
import { buildStageEvent, formatStageWhen, STAGE_LABELS } from '../../utils/calendar';
import { toTime, todayISO } from '../../utils/jobs';
import { Pill } from '../../ui/bits';
import Icon from '../../ui/Icon';
import Text from '../../ui/Text';
import { useTheme } from '../../ui/theme';
import CalendarLinks from './CalendarLinks';
import { STAGE_STATUSES, stageIcon } from './stages';

// Hiring stages from first to last. Those still to come get calendar links; past ones are just history.
const StageTimeline = ({ job }) => {
  const { c, tone } = useTheme();
  const stages = job.hiringStages;
  if (stages.length === 0) return <Text variant="small" color={c.muted}>No hiring stages added yet.</Text>;
  return (
    <View>
      {stages.map((stage, index) => {
        const status = STAGE_STATUSES[stage.status] || STAGE_STATUSES.pending;
        const isLast = index === stages.length - 1;
        const isUpcoming = stage.date && toTime(stage.date) >= toTime(todayISO());
        const event = isUpcoming ? buildStageEvent(job, stage, index) : null;
        return (
          <View key={index} style={styles.stage}>
            <View style={styles.rail}>
              <View style={[styles.icon, { backgroundColor: tone(status.tone).bg }]}>
                <Icon name={stageIcon(stage.type)} size={16} color={tone(status.tone).fg} />
              </View>
              {!isLast && <View style={[styles.line, { backgroundColor: c.border }]} />}
            </View>
            <View style={[styles.content, isLast && styles.last]}>
              <View style={styles.head}>
                <View style={styles.flex}>
                  <Text weight={600}>{STAGE_LABELS[stage.type] || 'Stage'}</Text>
                  <Text variant="small" color={c.muted}>Stage {index + 1} · {formatStageWhen(stage) || 'No date'}</Text>
                </View>
                <Pill tone={status.tone}>{status.label}</Pill>
              </View>
              {event && <CalendarLinks event={event} />}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  stage: { flexDirection: 'row', gap: 12 },
  rail: { alignItems: 'center' },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  line: { width: 1.5, flex: 1, minHeight: 14, marginVertical: 4, borderRadius: 1 },
  content: { flex: 1, minWidth: 0, gap: 10, paddingBottom: 20 },
  last: { paddingBottom: 0 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
});

export default StageTimeline;
