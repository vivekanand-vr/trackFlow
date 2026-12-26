import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatStageWhen } from '../../utils/calendar';
import { getFollowUpDays } from '../../utils/jobs';
import { Card, ConfirmSheet, Notice, SectionTitle, StatusBadge } from '../../ui/bits';
import Button, { IconButton } from '../../ui/Button';
import Icon from '../../ui/Icon';
import { Layer, Page } from '../../ui/Layer';
import Text, { Strong } from '../../ui/Text';
import { useTheme } from '../../ui/theme';
import { useToast } from '../../ui/Toast';
import EmailLog from '../email/EmailLog';
import { openLink } from '../links';
import { deleteJob } from './jobActions';
import { Monogram, NextStageBadge, SkillChips } from './JobCard';
import StageTimeline from './StageTimeline';

const Fact = ({ label, value }) => {
  const { c } = useTheme();
  return (
    <View style={styles.fact}>
      <Text variant="caption" color={c.muted}>{label}</Text>
      <Text weight={500} tabular color={value ? c.ink : c.faint}>{value || '—'}</Text>
    </View>
  );
};

const LinkRow = ({ icon, title, subtitle, url }) => {
  const { c } = useTheme();
  const toast = useToast();
  const open = async () => { if (!await openLink(url)) toast("Couldn't open this link.", { error: true }); };
  return (
    <Pressable onPress={url ? open : undefined} disabled={!url} accessibilityRole={url ? 'link' : undefined} style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} size={17} color={c.muted} />
      <View style={styles.flex}>
        <Text weight={500} numberOfLines={1}>{title}</Text>
        {!!subtitle && <Text variant="small" color={c.muted} numberOfLines={1}>{subtitle}</Text>}
      </View>
      {!!url && <Icon name="arrow-up-right" size={17} color={c.faint} />}
    </Pressable>
  );
};

const contactUrl = (contact) => {
  if (contact.includes('@')) return `mailto:${contact}`;
  const digits = contact.replace(/[^\d+]/g, '');
  return digits.replace('+', '').length >= 5 ? `tel:${digits}` : null;
};

const hostOf = (url) => /^https?:\/\/(?:www\.)?([^/?#]+)/i.exec(url)?.[1] || url;

// Everything about one application in one place.
const JobDetails = ({ job, onClose, onEdit, onEmail, onCalendar, onMove }) => {
  const { c } = useTheme();
  const toast = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const followUpDays = getFollowUpDays(job);

  return (
    <Page
      title={job.company}
      description={job.position}
      onClose={onClose}
      headerActions={(
        <>
          <IconButton icon="edit-2" label="Edit" onPress={() => onEdit(job)} />
          <IconButton icon="trash-2" label="Delete" onPress={() => setConfirmDelete(true)} />
        </>
      )}
      footer={(
        <>
          <Button icon="calendar" label="Calendar" grow onPress={() => onCalendar(job)} />
          <Button icon="mail" label="Draft email" variant="primary" grow onPress={() => onEmail(job)} />
        </>
      )}
    >
      <View style={styles.sections}>
        <View style={styles.hero}>
          <Monogram name={job.company} size={60} />
          <View style={styles.flex}>
            <Text variant="title">{job.company}</Text>
            <Text color={c.body}>{job.position}</Text>
          </View>
        </View>

        <View style={styles.badges}>
          <Pressable
            onPress={() => onMove(job)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Status: ${job.status || 'none'}. Change it`}
            style={({ pressed }) => [styles.status, { borderColor: c.border }, pressed && { opacity: 0.6 }]}
          >
            <StatusBadge status={job.status} />
            <Icon name="chevron-down" size={14} color={c.muted} />
          </Pressable>
          <NextStageBadge job={job} onPress={onCalendar} />
        </View>

        {followUpDays !== null && (
          <Notice tone="orange" icon="clock" action={{ label: 'Draft', onPress: () => onEmail(job) }}>
            No activity for {followUpDays} days. Consider sending a follow-up email.
          </Notice>
        )}

        <Card style={styles.facts}>
          <Fact label="CTC" value={job.salary && `₹${job.salary} LPA`} />
          <Fact label="Applied" value={formatStageWhen({ date: job.date })} />
          <Fact label="Location" value={job.location} />
        </Card>

        {job.keySkills.length > 0 && (
          <View>
            <SectionTitle>Key skills</SectionTitle>
            <View style={styles.badges}><SkillChips skills={job.keySkills} /></View>
          </View>
        )}

        <View>
          <SectionTitle>Hiring stages</SectionTitle>
          <Card style={styles.padded}><StageTimeline job={job} /></Card>
        </View>

        {!!(job.jobLink || job.recruiterName || job.recruiterContact) && (
          <View>
            <SectionTitle>Links and people</SectionTitle>
            <Card style={styles.links}>
              {!!job.jobLink && <LinkRow icon="external-link" title="Job posting" subtitle={hostOf(job.jobLink)} url={job.jobLink} />}
              {!!(job.recruiterName || job.recruiterContact) && (
                <LinkRow
                  icon="user"
                  title={job.recruiterName || job.recruiterContact}
                  subtitle={job.recruiterName ? job.recruiterContact : 'Recruiter'}
                  url={job.recruiterContact ? contactUrl(job.recruiterContact) : null}
                />
              )}
            </Card>
          </View>
        )}

        {!!job.notes && (
          <View>
            <SectionTitle>Notes</SectionTitle>
            <Card style={styles.padded}><Text selectable color={c.body}>{job.notes}</Text></Card>
          </View>
        )}

        {job.emailLog.length > 0 && (
          <View>
            <SectionTitle>Sent emails</SectionTitle>
            <Card style={styles.log}><EmailLog job={job} /></Card>
          </View>
        )}
      </View>

      {confirmDelete && (
        <Layer>
          <ConfirmSheet
            title="Delete application?"
            actions={[{
              label: 'Delete',
              variant: 'danger',
              onPress: () => {
                deleteJob(job.id);
                toast('Application deleted');
                onClose();
              },
            }]}
            onClose={() => setConfirmDelete(false)}
          >
            <Text color={c.body}>
              <Strong>{job.position}</Strong> at <Strong>{job.company}</Strong> will be removed. This can&apos;t be undone unless you&apos;ve exported your data.
            </Text>
          </ConfirmSheet>
        </Layer>
      )}
    </Page>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  sections: { gap: 24 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 8, borderWidth: 1, borderRadius: 14, padding: 1 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', padding: 16, gap: 16 },
  fact: { flexGrow: 1, flexBasis: 90, gap: 2 },
  padded: { padding: 16 },
  links: { paddingHorizontal: 16, paddingVertical: 4 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 },
  log: { paddingHorizontal: 16, paddingVertical: 4 },
});

export default JobDetails;
