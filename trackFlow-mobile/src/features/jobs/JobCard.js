import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatDate, getFollowUpDays } from '../../utils/jobs';
import { getNextStage, STAGE_LABELS, formatStageWhen } from '../../utils/calendar';
import { Pill, StatusBadge } from '../../ui/bits';
import { IconButton } from '../../ui/Button';
import Text from '../../ui/Text';
import { useTheme } from '../../ui/theme';

export const FollowUpBadge = ({ job }) => {
  const days = getFollowUpDays(job);
  if (days === null) return null;
  return <Pill tone="orange" icon="clock">Follow up · {days}d</Pill>;
};

// The next stage still to happen. Tapping it opens "Add to calendar".
export const NextStageBadge = ({ job, onPress }) => {
  const next = getNextStage(job);
  if (!next) return null;
  const label = `${STAGE_LABELS[next.type] || 'Stage'} · ${formatStageWhen(next).replace(/ \d{4}/, '')}`;
  return (
    <Pill tone="violet" icon="calendar" onPress={() => onPress(job)} accessibilityLabel={`Next: ${label}. Add it to your calendar`}>
      {label}
    </Pill>
  );
};

export const SkillChips = ({ skills }) => {
  const { c } = useTheme();
  return skills.map(skill => (
    <View key={skill} style={[styles.skill, { backgroundColor: c.sunken }]}>
      <Text variant="caption" weight={500} color={c.muted} numberOfLines={1}>{skill}</Text>
    </View>
  ));
};

// One short bar per hiring stage, filled as they're completed.
export const StageProgress = ({ job }) => {
  const { c, tone } = useTheme();
  const stages = job.hiringStages;
  if (stages.length === 0) return <Text variant="caption" color={c.faint}>No stages</Text>;
  const done = stages.filter(stage => stage.status === 'completed').length;
  const colorOf = (status) => ({
    completed: tone('emerald').solid, failed: tone('rose').solid, scheduled: tone('violet').solid,
  }[status] || c.border);
  return (
    <View accessible accessibilityLabel={`${done} of ${stages.length} hiring stages completed`} style={styles.progress}>
      <View style={styles.bars}>
        {stages.map((stage, i) => <View key={i} style={[styles.bar, { backgroundColor: colorOf(stage.status) }]} />)}
      </View>
      <Text variant="caption" weight={500} tabular color={c.muted}>{done}/{stages.length} stages</Text>
    </View>
  );
};

export const Monogram = ({ name, size = 42 }) => {
  const { c } = useTheme();
  return (
    <View style={[styles.monogram, { width: size, height: size, borderRadius: size * 0.31, backgroundColor: c.sunken }]}>
      <Text weight={700} color={c.body} style={{ fontSize: size * 0.4, lineHeight: size * 0.55 }}>
        {(Array.from(name.trim())[0] || '?').toUpperCase()}
      </Text>
    </View>
  );
};

// Tap for everything about the application. On the board (onMove given) the column shows the
// status, and a "Move to" button changes it.
const JobCard = ({ job, onOpen, onMove, onEmail, onCalendar, onEdit, style }) => {
  const { c } = useTheme();
  const badges = getFollowUpDays(job) !== null || getNextStage(job) || job.keySkills.length > 0;
  const meta = [job.salary && `₹${job.salary} LPA`, job.location, formatDate(job.date)].filter(Boolean).join('  ·  ');
  const recruiter = [job.recruiterName, job.recruiterContact].filter(Boolean).join(' · ');

  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }, style]}>
      <Pressable
        onPress={() => onOpen(job)}
        onLongPress={onMove ? () => onMove(job) : undefined}
        accessibilityRole="button"
        accessibilityLabel={`${job.position} at ${job.company}, ${job.status || 'no status'}`}
        accessibilityHint="Opens the details"
        style={({ pressed }) => [styles.main, pressed && { opacity: 0.6 }]}
      >
        <View style={styles.head}>
          <Monogram name={job.company} />
          <View style={styles.flex}>
            <Text variant="heading" numberOfLines={1}>{job.company}</Text>
            <Text variant="small" color={c.body} numberOfLines={1}>{job.position}</Text>
          </View>
          {!onMove && <StatusBadge status={job.status} />}
        </View>
        {!!meta && <Text variant="small" tabular color={c.muted}>{meta}</Text>}
        {badges && (
          <View style={styles.badges}>
            <NextStageBadge job={job} onPress={onCalendar} />
            <FollowUpBadge job={job} />
            <SkillChips skills={job.keySkills} />
          </View>
        )}
        {!!recruiter && <Text variant="caption" color={c.muted} numberOfLines={1}>{recruiter}</Text>}
      </Pressable>
      <View style={[styles.footer, { borderColor: c.hairline }]}>
        <Pressable onPress={() => onOpen(job)} accessible={false} style={styles.flex}><StageProgress job={job} /></Pressable>
        {onMove && <IconButton icon="move" size={17} label={`Move ${job.company} to another status`} onPress={() => onMove(job)} />}
        {!onMove && <IconButton icon="calendar" size={17} label="Add to calendar" onPress={() => onCalendar(job)} />}
        <IconButton icon="mail" size={17} label={job.emailLog.length ? `Draft email, ${job.emailLog.length} sent` : 'Draft email'} onPress={() => onEmail(job)} />
        <IconButton icon="edit-2" size={16} label="Edit" onPress={() => onEdit(job)} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  card: { borderWidth: 1, borderRadius: 18 },
  main: { padding: 14, paddingBottom: 12, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  monogram: { alignItems: 'center', justifyContent: 'center' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  skill: { height: 24, justifyContent: 'center', paddingHorizontal: 9, borderRadius: 12, maxWidth: '100%' },
  footer: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, paddingLeft: 14, paddingRight: 6, minHeight: 46 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bars: { flexDirection: 'row', gap: 3 },
  bar: { width: 12, height: 4, borderRadius: 2 },
});

export default memo(JobCard);
