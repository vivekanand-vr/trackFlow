import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { createEmptyJob, jobsStore, normalizeJob, needsAppliedDate, JOB_STATUSES } from '../../utils/jobs';
import { findByLink } from '../../utils/sharedJob';
import { DateInput } from '../../platform/dateTime';
import { Page } from '../../ui/Layer';
import { Notice, SectionTitle } from '../../ui/bits';
import Button from '../../ui/Button';
import ChipsInput from '../../ui/ChipsInput';
import Field, { Input, Select } from '../../ui/Field';
import Text from '../../ui/Text';
import { useTheme } from '../../ui/theme';
import { useToast } from '../../ui/Toast';
import { addJob, saveJob } from './jobActions';
import StageForm from './StageForm';

const MAX_SKILLS = 3;
const MAX_STAGES = 6;

// Digits and one decimal point, which also accepts a decimal comma.
const toNumberText = (text) => text.replace(',', '.').replace(/[^\d.]/g, '').replace(/^(\d*\.\d*)\..*$/, '$1');

const isTouched = (stage) => Boolean(stage.type || stage.status || stage.date);
const isComplete = (stage) => Boolean(stage.type && stage.status && stage.date);

const validate = (job) => {
  const errors = {};
  if (!job.company.trim()) errors.company = 'Enter the company';
  if (!job.position.trim()) errors.position = 'Enter the position';
  if (needsAppliedDate(job.status) && !job.date) errors.date = 'Pick the date you applied';
  if (job.jobLink.trim() && !/^[a-z][a-z\d+.-]*:\S+$/i.test(job.jobLink.trim())) errors.jobLink = 'Enter the full link, starting with https://';
  if (job.salary && Number.isNaN(parseFloat(job.salary))) errors.salary = 'Enter a number';
  if (job.hiringStages.some(stage => isTouched(stage) && !isComplete(stage))) {
    errors.stages = 'Give each stage a type, status and date, or remove it.';
  }
  return errors;
};

// Adds an application, starting from `draft` if there is one, or edits `job`. Mounted fresh each time it opens.
const JobForm = ({ job, draft, onClose }) => {
  const { c, statusTone } = useTheme();
  const toast = useToast();
  const [data, setData] = useState(() => (job ? normalizeJob(job) : { ...createEmptyJob(), ...draft }));
  const [tracked] = useState(() => draft && findByLink(jobsStore.getSnapshot().value, draft.jobLink));
  const [showErrors, setShowErrors] = useState(false);
  const skillsRef = useRef(null);
  const scrollRef = useRef(null);
  const positions = useRef({});

  const errors = showErrors ? validate(data) : {};
  const set = (field) => (value) => setData(prev => ({ ...prev, [field]: value }));
  const track = (section) => ({ onLayout: (e) => { positions.current[section] = e.nativeEvent.layout.y; } });

  const submit = (close) => {
    const edited = { ...data, keySkills: skillsRef.current.flush() };
    const found = validate(edited);
    if (Object.keys(found).length > 0) {
      setShowErrors(true);
      toast('Check the highlighted fields', { error: true });
      const section = Object.keys(found).some(key => key !== 'stages') ? 'role' : 'stages';
      scrollRef.current?.scrollTo({ y: positions.current[section] || 0, animated: true });
      return;
    }
    const result = {
      ...edited,
      recruiterName: edited.recruiterName.trim(),
      recruiterContact: edited.recruiterContact.trim(),
      jobLink: edited.jobLink.trim(),
      // Untouched stages are dropped.
      hiringStages: edited.hiringStages.filter(isTouched),
    };
    if (job) saveJob(job, result);
    else addJob(result);
    toast(job ? 'Changes saved' : 'Application added');
    close();
  };

  const statusOptions = [
    { value: '', label: 'No status', color: statusTone('').solid },
    ...JOB_STATUSES.map(status => ({ value: status, label: status, color: statusTone(status).solid })),
  ];

  return (
    <Page
      title={job ? 'Edit application' : 'New application'}
      description={job ? `${job.position} at ${job.company}` : 'A role you applied for, or one to save for later'}
      onClose={onClose}
      scrollRef={scrollRef}
      footer={(close) => (
        <>
          <Button label="Cancel" onPress={() => close()} />
          <Button label={job ? 'Save changes' : 'Add application'} variant="primary" grow onPress={() => submit(close)} />
        </>
      )}
    >
      <View style={styles.form}>
        {tracked && <Notice icon="copy">You already have this link, for {tracked.position} at {tracked.company}.</Notice>}
        <View {...track('role')} style={styles.fields}>
          <Field label="Company" required error={errors.company}>
            <Input label="Company" value={data.company} onChange={set('company')} invalid={errors.company} maxLength={40} placeholder="Acme Corp" autoCapitalize="words" />
          </Field>
          <Field label="Position" required error={errors.position}>
            <Input label="Position" value={data.position} onChange={set('position')} invalid={errors.position} maxLength={45} placeholder="Frontend Engineer" autoCapitalize="words" />
          </Field>
          <View style={styles.row}>
            <Field label="Status" style={styles.flex}>
              <Select label="Status" value={data.status} options={statusOptions} onChange={set('status')} />
            </Field>
            <Field
              label="Applied on"
              required={needsAppliedDate(data.status)}
              error={errors.date}
              hint={data.status === 'Saved' ? 'Leave empty until you apply' : undefined}
              style={styles.flex}
            >
              <DateInput label="Applied on" value={data.date} onChange={set('date')} />
            </Field>
          </View>
          <View style={styles.row}>
            <Field label="CTC (LPA)" hint="Empty if it isn't listed" error={errors.salary} style={styles.flex}>
              <Input label="CTC (LPA)" value={String(data.salary)} onChange={(v) => set('salary')(toNumberText(v))} keyboardType="decimal-pad" placeholder="18" />
            </Field>
            <Field label="Location" style={styles.flex}>
              <Input label="Location" value={data.location} onChange={set('location')} maxLength={50} placeholder="Bengaluru · Remote" autoCapitalize="words" />
            </Field>
          </View>
          <Field label="Job posting link" error={errors.jobLink}>
            <Input label="Job posting link" value={data.jobLink} onChange={set('jobLink')} invalid={errors.jobLink} keyboardType="url" autoCapitalize="none" autoCorrect={false} placeholder="https://" />
          </Field>
          <Field label="Key skills">
            <ChipsInput
              ref={skillsRef}
              label="Key skills"
              values={data.keySkills}
              onChange={set('keySkills')}
              max={MAX_SKILLS}
              placeholder="Type a skill and press Enter"
              fullPlaceholder="Maximum of three skills"
            />
          </Field>
        </View>

        <View {...track('stages')}>
          <SectionTitle>Hiring stages</SectionTitle>
          <Field error={errors.stages} hint="A time is optional. It makes a one-hour calendar event instead of an all-day one.">
            <StageForm stages={data.hiringStages} maxStages={MAX_STAGES} onChange={set('hiringStages')} />
          </Field>
        </View>

        <View>
          <SectionTitle>Recruiter</SectionTitle>
          <View style={styles.fields}>
            <Field label="Name">
              <Input label="Recruiter name" value={data.recruiterName} onChange={set('recruiterName')} maxLength={60} placeholder="Priya Sharma" autoCapitalize="words" />
            </Field>
            <Field label="Email or phone">
              <Input label="Recruiter email or phone" value={data.recruiterContact} onChange={set('recruiterContact')} maxLength={100} placeholder="priya@acme.com" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
            </Field>
          </View>
        </View>

        <View>
          <SectionTitle right={<Text variant="caption" tabular color={c.faint}>{data.notes.length}/300</Text>}>Notes</SectionTitle>
          <Input label="Notes" value={data.notes} onChange={set('notes')} multiline rows={3} maxLength={300} placeholder="Referral, team, anything worth remembering…" />
        </View>
      </View>
    </Page>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  form: { gap: 28 },
  fields: { gap: 16 },
  row: { flexDirection: 'row', gap: 12 },
});

export default JobForm;
