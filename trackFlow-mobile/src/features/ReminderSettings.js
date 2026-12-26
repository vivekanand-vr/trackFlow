import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { canNotify } from '../platform/notifications';
import { formatStageWhen } from '../utils/calendar';
import { jobsStore, toLocalISO } from '../utils/jobs';
import { buildReminders } from '../utils/reminders';
import { useStore } from '../utils/storage';
import { Notice, ToggleRow } from '../ui/bits';
import { IconButton } from '../ui/Button';
import { Layer, Sheet } from '../ui/Layer';
import Text from '../ui/Text';
import { useTheme } from '../ui/theme';
import { useReminders } from './reminders';

const pad = (n) => String(n).padStart(2, '0');
const formatWhen = (at) => {
  const d = new Date(at);
  return formatStageWhen({ date: toLocalISO(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}` });
};

const Next = () => {
  const { c } = useTheme();
  const { value: jobs } = useStore(jobsStore);
  const { settings } = useReminders();
  const [next] = buildReminders(jobs, settings);
  if (!next) return <Text variant="small" color={c.muted}>Nothing to remind you of yet. Add a date to a hiring stage, or an application to follow up on.</Text>;
  return (
    <View style={[styles.next, { backgroundColor: c.sunken }]}>
      <Text variant="caption" weight={600} color={c.muted}>Next · {formatWhen(next.at)}</Text>
      <Text weight={600}>{next.title}</Text>
      <Text variant="small" color={c.muted}>{next.body}</Text>
    </View>
  );
};

const Settings = () => {
  const { settings, access, isBlocked, change, allow, allowExact } = useReminders();
  const isOn = settings.stages || settings.followUps;
  return (
    <View style={styles.settings}>
      {isBlocked && (
        <Notice icon="bell-off" action={{ label: 'Allow', onPress: allow }}>Notifications are blocked, so reminders can&apos;t reach you.</Notice>
      )}
      {access?.allowed && !access.exact && isOn && (
        <Notice icon="clock" action={{ label: 'Allow', onPress: allowExact }}>
          Reminders can arrive late. To get them on time, allow alarms and reminders.
        </Notice>
      )}
      <View>
        <ToggleRow
          icon="calendar"
          title="Interviews and other stages"
          description="At 6 pm the day before, and an hour before. Without a time: at 9 am that day."
          value={settings.stages}
          onChange={(stages) => change({ stages })}
        />
        <ToggleRow
          icon="clock"
          title="Follow-ups"
          description="At 10 am, once there's been no news for 7 days."
          value={settings.followUps}
          onChange={(followUps) => change({ followUps })}
        />
      </View>
      {isOn && !isBlocked && <Next />}
    </View>
  );
};

// A bell that opens the reminder settings.
const ReminderSettings = () => {
  const { tone, c } = useTheme();
  const { isMissing } = useReminders();
  const [open, setOpen] = useState(false);
  if (!canNotify) return null;
  return (
    <>
      <View>
        <IconButton icon="bell" size={20} label={isMissing ? 'Reminders, blocked' : 'Reminders'} onPress={() => setOpen(true)} />
        {isMissing && <View pointerEvents="none" style={[styles.badge, { backgroundColor: tone('orange').solid, borderColor: c.bg }]} />}
      </View>
      {open && <Layer><Sheet title="Reminders" onClose={() => setOpen(false)}><Settings /></Sheet></Layer>}
    </>
  );
};

const styles = StyleSheet.create({
  settings: { gap: 14 },
  next: { borderRadius: 14, padding: 14, gap: 2 },
  badge: { position: 'absolute', top: 7, right: 7, width: 11, height: 11, borderRadius: 6, borderWidth: 2 },
});

export default ReminderSettings;
