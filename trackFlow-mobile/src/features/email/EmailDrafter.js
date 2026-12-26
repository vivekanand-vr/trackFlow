import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { DateInput } from '../../platform/dateTime';
import { canAttach, openDraft } from '../../platform/email';
import { canShare, share } from '../../platform/files';
import { contentToBase64 } from '../../platform/resumeStore';
import { buildEmailFile } from '../../utils/emailFile';
import { GENERATORS } from '../../utils/emailTemplates';
import { createEmailLogEntry, needsFollowUp } from '../../utils/jobs';
import { suggestPitch, isSenderReady, NOTICE_PERIOD_OPTIONS, PLACEHOLDER_PATTERN } from '../../utils/profiles';
import { useProfiles } from '../../utils/profilesContext';
import { formatBytes } from '../../utils/resumes';
import { ActionRow, Card, Notice, SectionTitle, Segmented } from '../../ui/bits';
import Button, { IconButton } from '../../ui/Button';
import Field, { Checkbox, growOnWeb, Input, Select, SuggestInput } from '../../ui/Field';
import Icon from '../../ui/Icon';
import { Layer, Page } from '../../ui/Layer';
import Screen from '../../ui/Screen';
import Text, { Strong } from '../../ui/Text';
import { useTheme } from '../../ui/theme';
import { useToast } from '../../ui/Toast';
import { useFiles } from '../files';
import { logEmail } from '../jobs/jobActions';
import ProfileView from '../profile/ProfileView';
import ResumeField from '../profile/ResumeField';
import EmailLog from './EmailLog';

const RECIPIENTS = [
  { value: 'recruiter', label: 'Recruiter' },
  { value: 'referral', label: 'Referral' },
];
const EMAIL_TYPES = [
  { value: 'application', label: 'Application' },
  { value: 'followup', label: 'Follow-up' },
];
const PANES = [
  { value: 'details', label: 'Details', icon: 'sliders' },
  { value: 'email', label: 'Email', icon: 'mail' },
];
const URL_PROPS = { keyboardType: 'url', autoCapitalize: 'none', autoCorrect: false };
const EMAIL_PROPS = { keyboardType: 'email-address', autoCapitalize: 'none', autoCorrect: false };

// The attached resume, and the ways of sending the email that carry it.
const Attachment = ({ resume, to, subject, body }) => {
  const { c } = useTheme();
  const toast = useToast();
  const { deliver } = useFiles();

  const shareEmail = async () => {
    try {
      await share(resume, { title: subject, text: body });
    } catch {
      toast("Couldn't open the share menu. Use Gmail or the email file instead.", { error: true });
    }
  };
  const saveEmail = async () => {
    try {
      const attachment = { name: resume.name, type: resume.type, base64: await contentToBase64(resume.content) };
      const text = buildEmailFile({ to, subject, body, attachment });
      await deliver({ name: 'email-with-resume.eml', type: 'message/rfc822', text }, { title: 'Email file', openLabel: 'Open in a mail app' });
    } catch {
      toast("Couldn't create the email file.", { error: true });
    }
  };

  return (
    <View style={[styles.attachment, { borderColor: c.hairline }]}>
      <View style={styles.attached}>
        <Icon name="paperclip" size={15} color={c.muted} />
        <Text variant="small" weight={600} numberOfLines={1} style={styles.shrink}>{resume.name}</Text>
        <Text variant="caption" color={c.muted}>{formatBytes(resume.size)}</Text>
      </View>
      <View style={styles.wrapRow}>
        {canShare(resume) && <Button size="sm" icon="share-2" label="Share" accessibilityLabel="Share the email and resume" onPress={shareEmail} />}
        <Button size="sm" icon="download" label="Email file (.eml)" onPress={saveEmail} />
      </View>
      <Text variant="caption" color={c.muted}>
        {canAttach
          ? 'Mail app, Gmail and Share attach your resume for you.'
          : "Gmail and Mail app links can't attach files, so they also download your resume for you to add. The email file includes it."}
      </Text>
    </View>
  );
};

// Shown until there are sender details and at least one pitch profile to write from.
const SetupGuide = ({ sender, pitches, openProfile }) => {
  const { c, tone } = useTheme();
  const steps = [
    { done: isSenderReady(sender), icon: 'user', title: '1. Add your details', description: 'Your name, experience, notice period and links.', tab: 'details' },
    { done: pitches.length > 0, icon: 'layers', title: '2. Create a pitch profile', description: 'An introduction and highlights for one kind of role. Start from a template or import a profiles file.', tab: 'pitches' },
  ];
  return (
    <View style={styles.setup}>
      <View style={styles.setupIntro}>
        <Text variant="heading">Set up your email profile</Text>
        <Text variant="small" color={c.muted}>Two quick steps, then every email is written from your own details and experience.</Text>
      </View>
      <Card style={styles.steps}>
        {steps.map(step => (
          <ActionRow
            key={step.tab}
            icon={step.done ? 'check' : step.icon}
            tint={step.done ? tone('emerald').solid : undefined}
            title={step.title}
            description={step.description}
            onPress={() => openProfile(step.tab)}
          />
        ))}
      </Card>
    </View>
  );
};

// Writes an email from your profile for one application, or a blank one when there's no job.
// A tab of its own, and a page over an application when given onClose.
const EmailDrafter = ({ job, onClose }) => {
  const { c, tone } = useTheme();
  const toast = useToast();
  const { sender, setSender, pitches, getResume } = useProfiles();
  const recruiterContact = job?.recruiterContact || '';

  const [pane, setPane] = useState('details');
  const [emailType, setEmailType] = useState(() => (job && needsFollowUp(job) ? 'followup' : 'application'));
  const [recipient, setRecipient] = useState('recruiter');
  const [pitchId, setPitchId] = useState(() => suggestPitch(job, pitches)?.id || null);
  const [logged, setLogged] = useState(null); // { id, key } of the email last marked as sent
  const [details, setDetails] = useState({
    position: job?.position || '',
    company: job?.company || '',
    jobLink: job?.jobLink || '',
    appliedOn: job?.date || '',
    recruiterName: job?.recruiterName || '',
    recruiterEmail: recruiterContact.includes('@') ? recruiterContact : '',
    // Referral contacts are kept separately so a job's recruiter never lands in a referral email.
    referrerName: '',
    referrerEmail: '',
    relationship: '',
    jobId: '',
  });
  const [mentionResume, setMentionResume] = useState(true);
  const [includeLinks, setIncludeLinks] = useState(true);
  const [profilePage, setProfilePage] = useState(null); // { tab, pitchId }

  // Manual edits to the generated text; null means "use the generated version".
  const [subjectOverride, setSubjectOverride] = useState(null);
  const [bodyOverride, setBodyOverride] = useState(null);

  const isReady = isSenderReady(sender) && pitches.length > 0;
  // Fall back to the best match if the chosen profile was deleted (or none was chosen yet).
  const pitch = pitches.find(p => p.id === pitchId) || suggestPitch(job, pitches);

  const isFollowUp = emailType === 'followup';
  const isReferral = recipient === 'referral';
  // Follow-ups don't mention a resume, so nothing is attached to them.
  const resume = pitch && mentionResume && !isFollowUp ? getResume(pitch.id) : null;
  const contactName = isReferral ? details.referrerName : details.recruiterName;
  const contactEmail = isReferral ? details.referrerEmail : details.recruiterEmail;

  const generated = useMemo(
    () => (pitch
      ? GENERATORS[recipient][emailType]({ pitch, sender, ...details, recruiterName: contactName, mentionResume, includeLinks })
      : { subject: '', body: '' }),
    [pitch, recipient, emailType, sender, details, contactName, mentionResume, includeLinks]
  );

  const subject = subjectOverride ?? generated.subject;
  const body = bodyOverride ?? generated.body;
  const to = contactEmail.trim();
  const isEdited = subjectOverride !== null || bodyOverride !== null;
  const hasPlaceholders = PLACEHOLDER_PATTERN.test(`${subject}\n${body}`);

  const bind = (field, label) => ({ label, value: details[field], onChange: (value) => setDetails(d => ({ ...d, [field]: value })) });
  const bindSender = (field, label) => ({ label, value: sender[field], onChange: (value) => setSender(s => ({ ...s, [field]: value })) });
  const resetEdits = () => {
    setSubjectOverride(null);
    setBodyOverride(null);
  };
  // Choosing a different kind of email starts from its own text.
  const choose = (setter) => (value) => { setter(value); resetEdits(); };
  const openProfile = (tab, id) => setProfilePage({ tab, pitchId: id });

  // TrackFlow can't see what you send, so you mark it. Changing who or what the email is for
  // makes it a different email that can be marked too.
  const emailKey = [recipient, emailType, pitch?.id, to].join('|');
  const isLogged = logged?.key === emailKey && job?.emailLog.some(entry => entry.id === logged.id);
  const markSent = () => {
    const entry = createEmailLogEntry({
      recipient, type: emailType, to: to || contactName.trim(), pitchName: pitch.name, resumeName: resume?.name || null,
    });
    logEmail(job.id, entry);
    setLogged({ id: entry.id, key: emailKey });
    toast('Logged as sent');
  };

  const copy = async (what, text) => {
    try {
      await Clipboard.setStringAsync(text);
      toast(`${what} copied`);
    } catch {
      toast("Couldn't copy the text.", { error: true });
    }
  };

  const openIn = async (app) => {
    try {
      const { opened, attached } = await openDraft({ app, to, subject, body, attachment: resume });
      if (!opened) toast('No mail app found on this device. Copy the email instead.', { error: true });
      else if (resume && !attached) toast('Add your resume to the draft before sending');
    } catch {
      toast("Couldn't open the mail app. Copy the email instead.", { error: true });
    }
  };

  const Frame = onClose ? Page : Screen;
  const placeholderNotice = hasPlaceholders && (
    <Notice action={{ label: 'Fix', onPress: () => openProfile('pitches', pitch.id) }}>
      This email still has <Strong>[bracketed]</Strong> placeholders. Fill them in your profile, or edit the text before sending.
    </Notice>
  );

  const detailsPane = isReady && pane === 'details' && (
    <View style={styles.sections}>
      <View style={styles.choices}>
        <Segmented label="Recipient" options={RECIPIENTS} value={recipient} onChange={choose(setRecipient)} stretch />
        <Segmented label="Email type" options={EMAIL_TYPES} value={emailType} onChange={choose(setEmailType)} stretch />
      </View>
      {placeholderNotice}

      <Field label="Pitch profile">
        <View style={styles.row}>
          <View style={styles.flex}>
            <Select label="Pitch profile" value={pitch.id} options={pitches.map(p => ({ value: p.id, label: p.name }))} onChange={choose(setPitchId)} />
          </View>
          <Button icon="edit-2" accessibilityLabel="Edit this pitch profile" onPress={() => openProfile('pitches', pitch.id)} />
        </View>
      </Field>

      <View>
        <SectionTitle>Role</SectionTitle>
        <View style={styles.fields}>
          <Field label="Position"><Input {...bind('position', 'Position')} placeholder={pitch.defaultRole || 'Job title'} /></Field>
          <Field label="Company"><Input {...bind('company', 'Company')} placeholder="Acme Corp" /></Field>
          <Field label="Job link"><Input {...bind('jobLink', 'Job link')} {...URL_PROPS} placeholder="https://" /></Field>
          {isReferral && (
            <Field label="Job ID" hint="Optional. Referral forms often ask for it"><Input {...bind('jobId', 'Job ID')} placeholder="R-12345" /></Field>
          )}
          {isFollowUp && !isReferral && <Field label="Applied on"><DateInput {...bind('appliedOn', 'Applied on')} /></Field>}
        </View>
      </View>

      <View>
        <SectionTitle>{isReferral ? 'Contact' : 'Recruiter'}</SectionTitle>
        {isReferral ? (
          <View style={styles.fields}>
            <Field label="Contact name"><Input {...bind('referrerName', 'Contact name')} autoCapitalize="words" placeholder="Rahul Mehta" /></Field>
            <Field label="Contact email" hint="Fills the To field in Gmail or your mail app"><Input {...bind('referrerEmail', 'Contact email')} {...EMAIL_PROPS} placeholder="rahul@acme.com" /></Field>
            {!isFollowUp && (
              <Field label="How you know them" hint="Optional. Becomes the opening line"><Input {...bind('relationship', 'How you know them')} placeholder="We studied together at university" /></Field>
            )}
          </View>
        ) : (
          <View style={styles.fields}>
            <Field label="Recruiter name"><Input {...bind('recruiterName', 'Recruiter name')} autoCapitalize="words" placeholder="Priya Sharma" /></Field>
            <Field label="Recruiter email" hint="Fills the To field in Gmail or your mail app"><Input {...bind('recruiterEmail', 'Recruiter email')} {...EMAIL_PROPS} placeholder="priya@acme.com" /></Field>
          </View>
        )}
      </View>

      <View>
        <SectionTitle>About you</SectionTitle>
        <View style={styles.fields}>
          <Field label="Notice period" hint="Saved to your details"><SuggestInput {...bindSender('noticePeriod', 'Notice period')} suggestions={NOTICE_PERIOD_OPTIONS} /></Field>
          <Field label="Experience" hint="Saved to your details"><Input {...bindSender('experience', 'Experience')} placeholder="3+ years" /></Field>
          {!isFollowUp && <ResumeField key={pitch.id} pitch={pitch} hint={`Saved to the ${pitch.name} profile`} />}
          <View>
            {!isFollowUp && <Checkbox checked={mentionResume} onChange={setMentionResume} label="Attach and mention resume" />}
            <Checkbox checked={includeLinks} onChange={setIncludeLinks} label="Add LinkedIn and GitHub to signature" />
          </View>
          <Pressable onPress={() => openProfile('details')} accessibilityRole="button" style={[styles.signed, { borderColor: c.border }]}>
            <Text variant="small" color={c.muted} numberOfLines={1} style={styles.flex}>
              Signed as <Strong>{sender.name}</Strong>{!!sender.phone && ` · ${sender.phone}`}
            </Text>
            <Text variant="small" weight={600}>Edit</Text>
          </Pressable>
        </View>
      </View>

      {job?.emailLog.length > 0 && (
        <View>
          <SectionTitle>Sent emails</SectionTitle>
          <Card style={styles.log}><EmailLog job={job} /></Card>
        </View>
      )}
    </View>
  );

  const emailPane = isReady && pane === 'email' && (
    <View style={styles.emailPane}>
      {placeholderNotice}
      {isEdited && (
        <Notice tone="zinc" icon="edit-3" action={{ label: 'Reset', onPress: resetEdits }}>
          Edited by hand. Changes in Details won&apos;t appear until you reset.
        </Notice>
      )}
      <Card>
        <View style={[styles.line, { borderColor: c.hairline }]}>
          <Text variant="small" color={c.muted} style={styles.lineLabel}>To</Text>
          <Text variant="small" numberOfLines={1} color={to ? c.ink : c.faint} style={styles.flex}>{to || 'Not set'}</Text>
        </View>
        <View style={[styles.line, styles.subjectLine, { borderColor: c.hairline }]}>
          <TextInput
            value={subject}
            onChangeText={setSubjectOverride}
            accessibilityLabel="Subject"
            placeholder="Subject"
            placeholderTextColor={c.faint}
            multiline
            submitBehavior="blurAndSubmit"
            cursorColor={c.ink}
            style={[styles.subject, growOnWeb, { color: c.ink }]}
          />
          <IconButton icon="copy" size={16} label="Copy subject" onPress={() => copy('Subject', subject)} />
        </View>
        <TextInput
          value={body}
          onChangeText={setBodyOverride}
          accessibilityLabel="Email body"
          multiline
          scrollEnabled={false}
          cursorColor={c.ink}
          style={[styles.body, growOnWeb, { color: c.body }]}
        />
        <View style={styles.bodyActions}>
          <Button size="sm" variant="ghost" icon="copy" label="Copy body" onPress={() => copy('Body', body)} />
        </View>
        {resume && <Attachment resume={resume} to={to} subject={subject} body={body} />}
      </Card>
    </View>
  );

  return (
    <Frame
      title="Email drafter"
      description={job ? `${job.position} at ${job.company}` : 'Fill in the details, then send it yourself'}
      onClose={onClose}
      headerActions={isReady && job && (isLogged
        ? (
          <View style={styles.logged}>
            <Icon name="check-circle" size={16} color={tone('emerald').solid} />
            <Text variant="small" weight={600} color={tone('emerald').fg}>Logged</Text>
          </View>
        )
        : <Button size="sm" icon="check-circle" label="Mark sent" accessibilityLabel="Mark as sent" accessibilityHint="Logs this email and resets the follow-up reminder" onPress={markSent} />
      )}
      toolbar={isReady && <Segmented label="Drafter section" options={PANES} value={pane} onChange={setPane} stretch />}
      footer={isReady && (pane === 'details'
        ? <Button variant="primary" label="See the email" icon="arrow-right" grow onPress={() => setPane('email')} />
        : (
          <>
            <Button icon="mail" label="Mail app" grow onPress={() => openIn('mail')} />
            <Button icon="mci:gmail" tint="#EA4335" label="Gmail" grow onPress={() => openIn('gmail')} />
            <Button variant="primary" icon="copy" label="Copy" accessibilityLabel="Copy email" grow onPress={() => copy('Email', `Subject: ${subject}\n\n${body}`)} />
          </>
        )
      )}
    >
      {!isReady && <SetupGuide sender={sender} pitches={pitches} openProfile={openProfile} />}
      {detailsPane}
      {emailPane}
      {profilePage && (
        <Layer>
          <ProfileView initialTab={profilePage.tab} initialPitchId={profilePage.pitchId} onClose={() => setProfilePage(null)} />
        </Layer>
      )}
    </Frame>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  shrink: { flexShrink: 1 },
  row: { flexDirection: 'row', gap: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sections: { gap: 26 },
  choices: { gap: 8 },
  fields: { gap: 16 },
  setup: { gap: 18, paddingTop: 8 },
  setupIntro: { gap: 4 },
  steps: { paddingHorizontal: 18, paddingVertical: 8 },
  signed: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, minHeight: 48 },
  log: { paddingHorizontal: 16, paddingVertical: 4 },
  logged: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10 },
  emailPane: { gap: 12 },
  line: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, paddingHorizontal: 16, minHeight: 46 },
  lineLabel: { width: 32 },
  subjectLine: { paddingRight: 6 },
  subject: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 15, lineHeight: 21, paddingVertical: 11, paddingHorizontal: 0 },
  body: {
    fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 23, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6,
    minHeight: 320, textAlignVertical: 'top',
  },
  bodyActions: { alignItems: 'flex-start', paddingHorizontal: 4, paddingBottom: 6 },
  attachment: { borderTopWidth: 1, padding: 16, gap: 10 },
  attached: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});

export default EmailDrafter;
