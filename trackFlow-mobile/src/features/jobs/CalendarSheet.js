import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { getJobEvents, STAGE_LABELS, formatStageWhen, slugify } from '../../utils/calendar';
import { EmptyState, Notice, Pill } from '../../ui/bits';
import { Sheet } from '../../ui/Layer';
import Button from '../../ui/Button';
import Icon from '../../ui/Icon';
import Text from '../../ui/Text';
import { useTheme } from '../../ui/theme';
import CalendarLinks, { useIcs } from './CalendarLinks';
import { stageIcon } from './stages';

const Item = ({ item }) => {
  const { c, tone } = useTheme();
  const isStage = item.kind === 'stage';
  const colors = tone(!item.upcoming ? 'zinc' : isStage ? 'violet' : 'orange');
  return (
    <View style={styles.item}>
      <View style={[styles.icon, { backgroundColor: colors.bg }]}>
        <Icon name={isStage ? stageIcon(item.stage.type) : 'clock'} size={16} color={colors.fg} />
      </View>
      <View style={styles.content}>
        <View style={styles.title}>
          <Text weight={600} style={styles.shrink}>{isStage ? STAGE_LABELS[item.stage.type] || 'Hiring stage' : 'Follow-up reminder'}</Text>
          {isStage
            ? <Pill tone={item.upcoming ? 'violet' : 'zinc'}>{item.upcoming ? 'Upcoming' : 'Past'}</Pill>
            : item.due && <Pill tone="orange">Due now</Pill>}
        </View>
        <Text variant="small" color={c.muted}>
          {isStage
            ? `${formatStageWhen(item.stage)}${item.stage.time ? ' · 1 hour' : ' · All day'}`
            : `${formatStageWhen({ date: item.event.startDate })} · All day`}
        </Text>
        <View style={styles.links}><CalendarLinks event={item.event} /></View>
      </View>
    </View>
  );
};

// Every calendar-worthy event for one application, to add one by one or all at once.
const CalendarSheet = ({ job, onClose, onEdit }) => {
  const { c } = useTheme();
  const openIcs = useIcs();
  const items = getJobEvents(job);
  const upcoming = items.filter(item => item.upcoming);
  // Past stages, most recent first. Hidden by default when something is coming up.
  const past = items.filter(item => !item.upcoming).reverse();
  const [showPast, setShowPast] = useState(upcoming.length === 0);
  const hasUntimed = items.some(item => item.kind === 'stage' && !item.stage.time);

  return (
    <Sheet
      title="Add to calendar"
      description={`${job.position} at ${job.company}`}
      onClose={onClose}
      footer={(close) => (
        <>
          <Button icon="edit-2" label="Edit stages" grow onPress={() => close(() => onEdit(job))} />
          {upcoming.length > 1
            ? <Button variant="primary" icon="calendar" label="Add all" accessibilityLabel="Add all upcoming events" grow onPress={() => openIcs(upcoming.map(item => item.event), `${slugify(job.company)}-schedule`)} />
            : <Button label="Done" variant="primary" grow onPress={() => close()} />}
        </>
      )}
    >
      {items.length === 0 ? (
        <EmptyState
          icon="calendar"
          title="Nothing to schedule yet"
          message="Add a date (and optionally a time) to this application's hiring stages to put them on your calendar."
        />
      ) : (
        <View style={styles.list}>
          {upcoming.map(item => <Item key={item.event.uid} item={item} />)}
          {past.length > 0 && upcoming.length > 0 && (
            <Pressable
              onPress={() => setShowPast(v => !v)}
              accessibilityRole="button"
              accessibilityState={{ expanded: showPast }}
              style={styles.toggle}
            >
              <Icon name={showPast ? 'chevron-up' : 'chevron-down'} size={16} color={c.muted} />
              <Text variant="small" weight={600} color={c.muted}>
                {showPast ? 'Hide' : 'Show'} {past.length} past {past.length === 1 ? 'stage' : 'stages'}
              </Text>
            </Pressable>
          )}
          {showPast && past.map(item => <Item key={item.event.uid} item={item} />)}
          {hasUntimed && (
            <Notice tone="zinc" icon="info">
              Stages without a time are added as all-day events. Add a time to a stage to create a 1-hour event with a reminder 30 minutes before.
            </Notice>
          )}
        </View>
      )}
    </Sheet>
  );
};

const styles = StyleSheet.create({
  shrink: { flexShrink: 1 },
  list: { gap: 20, paddingTop: 4 },
  item: { flexDirection: 'row', gap: 12 },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1, minWidth: 0 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 24 },
  links: { marginTop: 9 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32 },
});

export default CalendarSheet;
