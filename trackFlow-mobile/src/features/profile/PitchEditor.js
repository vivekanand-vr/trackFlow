import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { PLACE } from '../../platform/files';
import { GENERATORS } from '../../utils/emailTemplates';
import { MAX_HIGHLIGHTS, EXPERIENCE_TOKEN, hasPlaceholders } from '../../utils/profiles';
import { useProfiles } from '../../utils/profilesContext';
import { Card, Notice, Segmented } from '../../ui/bits';
import Button, { IconButton } from '../../ui/Button';
import ChipsInput from '../../ui/ChipsInput';
import Field, { Input } from '../../ui/Field';
import Icon from '../../ui/Icon';
import Text, { Strong } from '../../ui/Text';
import { useTheme } from '../../ui/theme';
import ResumeField from './ResumeField';

const PREVIEW_TYPES = [
  { value: 'application', label: 'Application' },
  { value: 'followup', label: 'Follow-up' },
];

// A sample job for the preview, so the email reads like a real one.
const sampleFor = (pitch) => ({ position: pitch.defaultRole, company: 'Acme', recruiterName: 'Priya', appliedOn: '', jobLink: '' });

const Preview = ({ pitch }) => {
  const { c } = useTheme();
  const { sender } = useProfiles();
  const [type, setType] = useState('application');
  const email = useMemo(() => GENERATORS.recruiter[type]({ pitch, sender, ...sampleFor(pitch) }), [type, pitch, sender]);
  return (
    <Card style={styles.preview}>
      <Text variant="caption" color={c.muted}>Sample job at Acme</Text>
      <Segmented label="Preview email type" options={PREVIEW_TYPES} value={type} onChange={setType} stretch />
      <Text weight={600}>{email.subject}</Text>
      <Text variant="small" color={c.body} style={styles.previewBody}>{email.body}</Text>
    </Card>
  );
};

// Edits one pitch profile. Every change is saved straight away.
const PitchEditor = ({ pitch }) => {
  const { c } = useTheme();
  const { upsertPitch } = useProfiles();
  const [showPreview, setShowPreview] = useState(false);
  const set = (field, value) => upsertPitch({ ...pitch, [field]: value });
  const bind = (field, label) => ({ label, value: pitch[field], onChange: (value) => set(field, value) });

  return (
    <View style={styles.fields}>
      {hasPlaceholders(pitch) && (
        <Notice>Replace the <Strong>[bracketed]</Strong> text with your own before sending emails from this profile.</Notice>
      )}
      <Field label="Profile name" required>
        <Input {...bind('name', 'Profile name')} placeholder="Backend (Java / Node.js)" />
      </Field>
      <Field label="Default job title" hint="Used when the email has no position">
        <Input {...bind('defaultRole', 'Default job title')} placeholder="Backend Engineer" />
      </Field>
      <Field label="Subject tag" hint={'Follows your experience in the subject: "3+ years Java & Node.js"'}>
        <Input {...bind('subjectTag', 'Subject tag')} placeholder="Java & Node.js" />
      </Field>
      <ResumeField pitch={pitch} hint={`Attached to emails written from this profile. Stored ${PLACE} and included when you export.`} />
      <Field label="Introduction" hint={`One or two sentences about you. ${EXPERIENCE_TOKEN} is replaced with your experience.`}>
        <Input {...bind('intro', 'Introduction')} multiline rows={3} />
      </Field>
      <Field
        label="Highlights"
        hint={`Up to ${MAX_HIGHLIGHTS}. Lead with what you did and its result, e.g. “Rebuilt the checkout flow, cutting load times by 40%.” Referral emails use the first three.`}
      >
        <View style={styles.highlights}>
          {pitch.highlights.map((highlight, index) => (
            <View key={index} style={styles.highlight}>
              <Text variant="small" weight={600} tabular color={c.faint} style={styles.number}>{index + 1}</Text>
              <View style={styles.flex}>
                <Input
                  label={`Highlight ${index + 1}`}
                  value={highlight}
                  onChange={(value) => set('highlights', pitch.highlights.map((h, i) => (i === index ? value : h)))}
                  multiline
                  rows={2}
                />
              </View>
              <IconButton
                icon="trash-2"
                size={16}
                label={`Remove highlight ${index + 1}`}
                onPress={() => set('highlights', pitch.highlights.filter((_, i) => i !== index))}
              />
            </View>
          ))}
          {pitch.highlights.length < MAX_HIGHLIGHTS && (
            <Button size="sm" icon="plus" label="Add highlight" style={styles.start} onPress={() => set('highlights', [...pitch.highlights, ''])} />
          )}
        </View>
      </Field>
      <Field label="Follow-up summary" hint={'One sentence for follow-ups, after "As a quick reminder,". Start with "I\'m…"'}>
        <Input {...bind('summary', 'Follow-up summary')} multiline rows={2} />
      </Field>
      <Field label="Keywords" hint="Matched against a job's position and key skills to pick this profile automatically">
        <ChipsInput
          label="Keywords"
          values={pitch.keywords}
          onChange={(keywords) => set('keywords', keywords)}
          placeholder="e.g. java, react, data"
        />
      </Field>
      <View style={styles.previewArea}>
        <Pressable
          onPress={() => setShowPreview(v => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: showPreview }}
          style={styles.toggle}
        >
          <Icon name={showPreview ? 'chevron-up' : 'chevron-down'} size={17} color={c.body} />
          <Text variant="small" weight={600} color={c.body}>{showPreview ? 'Hide' : 'Show'} email preview</Text>
        </Pressable>
        {showPreview && <Preview pitch={pitch} />}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  start: { alignSelf: 'flex-start' },
  fields: { gap: 18 },
  highlights: { gap: 8 },
  highlight: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  number: { width: 16, marginTop: 13 },
  previewArea: { gap: 8 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, alignSelf: 'flex-start' },
  preview: { padding: 16, gap: 12 },
  previewBody: { lineHeight: 20 },
});

export default PitchEditor;
