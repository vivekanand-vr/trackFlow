import { useMemo, useState } from 'react';
import { FiCopy, FiCheck, FiMail, FiRotateCcw, FiCheckCircle, FiEdit2, FiAlertTriangle, FiUser, FiLayers, FiPaperclip, FiShare2, FiDownload } from 'react-icons/fi';
import { SiGmail } from 'react-icons/si';
import Modal from '../design/Modal';
import Button from '../design/Button';
import Field from '../design/Field';
import Select from '../design/Select';
import SegmentedControl from '../design/SegmentedControl';
import { inputClass } from '../design/styles';
import ProfileModal from '../profile/ProfileModal';
import ResumeField from '../profile/ResumeField';
import EmailLog from '../EmailLog';
import { GENERATORS } from '../../utils/emailTemplates';
import { useProfiles } from '../../utils/profilesContext';
import { suggestPitch, isSenderReady, NOTICE_PERIOD_OPTIONS, PLACEHOLDER_PATTERN } from '../../utils/profiles';
import { needsFollowUp, createEmailLogEntry } from '../../utils/jobs';
import { formatBytes } from '../../utils/resumes';
import { buildEmailFile } from '../../utils/emailFile';
import { downloadBlob } from '../../utils/download';

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
};

const RECIPIENTS = [
  { value: 'recruiter', label: 'Recruiter' },
  { value: 'referral', label: 'Referral' },
];

const EMAIL_TYPES = [
  { value: 'application', label: 'Application' },
  { value: 'followup', label: 'Follow-up' },
];

const CopyButton = ({ copied, onCopy, label, variant = 'secondary' }) => (
  <Button size="sm" variant={variant} onClick={onCopy} className="flex-1 sm:flex-none">
    {copied ? <FiCheck className="h-4 w-4 text-emerald-500" /> : <FiCopy className="h-4 w-4" />}
    {copied ? 'Copied' : label}
  </Button>
);

const Checkbox = ({ checked, onChange, children }) => (
  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-700">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="h-4 w-4 rounded border-zinc-300 accent-zinc-900"
    />
    {children}
  </label>
);

// The attached resume, and the ways of sending the email that can carry it.
const AttachmentBar = ({ resume, to, subject, body }) => {
  const [error, setError] = useState('');
  const file = useMemo(() => new File([resume.blob], resume.name, { type: resume.type }), [resume]);
  const canShare = Boolean(navigator.canShare?.({ files: [file] }));

  const share = async () => {
    setError('');
    try {
      await navigator.share({ files: [file], title: subject, text: body });
    } catch (err) {
      // AbortError: the share sheet was closed without choosing an app.
      if (err.name !== 'AbortError') setError("Couldn't open the share menu. Use Gmail or the email file instead.");
    }
  };

  const downloadEmail = async () => {
    setError('');
    try {
      downloadBlob(await buildEmailFile({ to, subject, body, attachment: resume }), 'email-with-resume.eml');
    } catch {
      setError("Couldn't create the email file.");
    }
  };

  return (
    <div className="border-t border-zinc-200 bg-zinc-50 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex min-w-0 flex-1 basis-40 items-center gap-2 text-sm">
          <FiPaperclip className="h-4 w-4 shrink-0 text-zinc-400" />
          <span className="truncate font-medium text-zinc-900" title={resume.name}>{resume.name}</span>
          <span className="shrink-0 text-xs text-zinc-500">{formatBytes(resume.size)}</span>
        </span>
        {canShare && (
          <Button size="xs" onClick={share} title="Send the email and resume to an app on this device">
            <FiShare2 className="h-3.5 w-3.5" /> Share
          </Button>
        )}
        <Button size="xs" onClick={downloadEmail} title="A draft with the resume attached, for Outlook and other desktop mail apps">
          <FiDownload className="h-3.5 w-3.5" /> Email file (.eml)
        </Button>
      </div>
      <p className="mt-1.5 text-xs text-zinc-500">
        <strong className="font-medium">Gmail</strong> and <strong className="font-medium">Mail app</strong> links can&apos;t attach files, so they also download your resume for you to add.{' '}
        {canShare ? 'Share and Email file include it.' : 'The email file includes it.'}
      </p>
      {error && <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
};

const SetupStep = ({ done, icon: Icon, title, description, actionLabel, onAction }) => (
  <li className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-white p-4">
    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${done ? 'bg-emerald-50 text-emerald-600' : 'bg-zinc-100 text-zinc-600'}`}>
      {done ? <FiCheck className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
    </div>
    <div className="min-w-0 flex-1">
      <p className="text-sm font-medium text-zinc-900">{title}</p>
      <p className="mt-0.5 text-sm text-zinc-500">{description}</p>
    </div>
    <Button size="sm" variant={done ? 'secondary' : 'primary'} onClick={onAction} className="mt-0.5">
      {done ? 'Edit' : actionLabel}
    </Button>
  </li>
);

// Shown until there are sender details and at least one pitch profile to write from.
const SetupGuide = ({ sender, pitches, openProfile }) => (
  <div className="mx-auto max-w-xl py-4">
    <div className="mb-5 text-center">
      <h3 className="text-base font-semibold text-zinc-900">Set up your email profile</h3>
      <p className="mt-1 text-sm text-zinc-500">Two quick steps, then every email is written from your own details and experience.</p>
    </div>
    <ol className="space-y-3">
      <SetupStep
        done={isSenderReady(sender)}
        icon={FiUser}
        title="1. Add your details"
        description="Your name, experience, notice period and links."
        actionLabel="Add details"
        onAction={() => openProfile('details')}
      />
      <SetupStep
        done={pitches.length > 0}
        icon={FiLayers}
        title="2. Create a pitch profile"
        description="An introduction and highlights for one kind of role. Start from a template or import a profiles file."
        actionLabel="Create"
        onAction={() => openProfile('pitches')}
      />
    </ol>
  </div>
);

const EmailDrafterModal = ({ job, onClose, onLogEmail, onUnlogEmail }) => {
  const { sender, setSender, pitches, getResume } = useProfiles();
  const recruiterContact = job?.recruiterContact || '';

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
  const [profileModal, setProfileModal] = useState(null); // { tab, pitchId }

  // Manual edits to the generated text; null means "use the generated version".
  const [subjectOverride, setSubjectOverride] = useState(null);
  const [bodyOverride, setBodyOverride] = useState(null);
  const [copied, setCopied] = useState('');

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
      ? GENERATORS[recipient][emailType]({
        pitch,
        sender,
        ...details,
        recruiterName: contactName,
        mentionResume,
        includeLinks,
      })
      : { subject: '', body: '' }),
    [pitch, recipient, emailType, sender, details, contactName, mentionResume, includeLinks]
  );

  const subject = subjectOverride ?? generated.subject;
  const body = bodyOverride ?? generated.body;
  const isEdited = subjectOverride !== null || bodyOverride !== null;
  const hasPlaceholders = PLACEHOLDER_PATTERN.test(`${subject}\n${body}`);

  const updateDetail = (e) => setDetails((d) => ({ ...d, [e.target.name]: e.target.value }));
  const updateSender = (e) => setSender((s) => ({ ...s, [e.target.name]: e.target.value }));

  const resetEdits = () => {
    setSubjectOverride(null);
    setBodyOverride(null);
  };

  const openProfile = (tab, id) => setProfileModal({ tab, pitchId: id });

  // TrackFlow can't see what you send, so you mark it. Changing who or what the email is for
  // makes it a different email that can be marked too.
  const emailKey = [recipient, emailType, pitch?.id, contactEmail.trim()].join('|');
  const isLogged = logged?.key === emailKey && job?.emailLog.some(entry => entry.id === logged.id);
  const markSent = () => {
    const entry = createEmailLogEntry({
      recipient,
      type: emailType,
      to: contactEmail.trim() || contactName.trim(),
      pitchName: pitch.name,
      resumeName: resume?.name || null,
    });
    onLogEmail(job.id, entry);
    setLogged({ id: entry.id, key: emailKey });
  };

  const handleCopy = async (key, text) => {
    await copyText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 1500);
  };

  const to = contactEmail.trim();
  const mailtoHref = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  // These links can't carry a file, so download the resume alongside for the user to attach.
  const downloadResume = () => { if (resume) downloadBlob(resume.blob, resume.name); };

  const markAction = isReady && job && (
    isLogged ? (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600">
        <FiCheckCircle className="h-4 w-4" /> Logged
      </span>
    ) : (
      <Button
        size="sm"
        onClick={markSent}
        title="Log this email with its profile and resume, and reset the follow-up reminder"
      >
        <FiCheckCircle className="h-4 w-4" /> Mark as sent
      </Button>
    )
  );

  return (
    <Modal
      title="Email drafter"
      description={job ? `${job.position} at ${job.company}` : 'Fill in the details, copy the draft, and send it yourself.'}
      size="2xl"
      onClose={onClose}
      headerActions={markAction}
      footer={isReady && (
        <>
          <CopyButton copied={copied === 'subject'} onCopy={() => handleCopy('subject', subject)} label="Subject" />
          <CopyButton copied={copied === 'body'} onCopy={() => handleCopy('body', body)} label="Body" />
          <Button as="a" size="sm" href={mailtoHref} onClick={downloadResume} className="flex-1 sm:flex-none">
            <FiMail className="h-4 w-4" /> Mail app
          </Button>
          <Button as="a" size="sm" href={gmailHref} onClick={downloadResume} target="_blank" rel="noopener noreferrer" className="flex-1 sm:flex-none">
            <SiGmail className="h-4 w-4" /> Gmail
          </Button>
          <CopyButton
            variant="primary"
            copied={copied === 'all'}
            onCopy={() => handleCopy('all', `Subject: ${subject}\n\n${body}`)}
            label="Copy email"
          />
        </>
      )}
    >
      {!isReady ? (
        <SetupGuide sender={sender} pitches={pitches} openProfile={openProfile} />
      ) : (
        <>
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-2">
              <SegmentedControl label="Recipient" options={RECIPIENTS} value={recipient} onChange={(v) => { setRecipient(v); resetEdits(); }} />
              <SegmentedControl label="Email type" options={EMAIL_TYPES} value={emailType} onChange={(v) => { setEmailType(v); resetEdits(); }} />
            </div>
            <div className="flex items-center gap-2 lg:ml-auto">
              <Select
                value={pitch.id}
                onChange={(e) => { setPitchId(e.target.value); resetEdits(); }}
                aria-label="Pitch profile"
                className="min-w-0 flex-1 lg:w-72 lg:flex-none"
              >
                {pitches.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
              <Button onClick={() => openProfile('pitches', pitch.id)} title="Edit this pitch profile or manage profiles">
                <FiEdit2 className="h-4 w-4" /> <span className="hidden sm:inline">Edit profile</span>
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            {/* Inputs */}
            <div className="space-y-4 lg:col-span-2">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Position">
                  <input name="position" value={details.position} onChange={updateDetail} placeholder={pitch.defaultRole || 'Job title'} className={inputClass} />
                </Field>
                <Field label="Company">
                  <input name="company" value={details.company} onChange={updateDetail} placeholder="Acme Corp" className={inputClass} />
                </Field>
                <Field label="Job link" className={isReferral ? '' : 'sm:col-span-2'}>
                  <input name="jobLink" inputMode="url" value={details.jobLink} onChange={updateDetail} placeholder="https://" className={inputClass} />
                </Field>
                {isReferral && (
                  <Field label="Job ID" hint="Optional. Referral forms often ask for it">
                    <input name="jobId" value={details.jobId} onChange={updateDetail} placeholder="R-12345" className={inputClass} />
                  </Field>
                )}
                {isFollowUp && !isReferral && (
                  <Field label="Applied on" className="sm:col-span-2">
                    <input type="date" name="appliedOn" value={details.appliedOn} onChange={updateDetail} className={inputClass} />
                  </Field>
                )}
                {isReferral ? (
                  <>
                    <Field label="Contact name">
                      <input name="referrerName" value={details.referrerName} onChange={updateDetail} placeholder="Rahul Mehta" className={inputClass} />
                    </Field>
                    <Field label="Contact email" hint="Fills the To field in Gmail or your mail app">
                      <input name="referrerEmail" type="email" inputMode="email" value={details.referrerEmail} onChange={updateDetail} placeholder="rahul@acme.com" className={inputClass} />
                    </Field>
                    {!isFollowUp && (
                      <Field label="How you know them" hint="Optional. Becomes the opening line" className="sm:col-span-2">
                        <input name="relationship" value={details.relationship} onChange={updateDetail} placeholder="We studied together at university" className={inputClass} />
                      </Field>
                    )}
                  </>
                ) : (
                  <>
                    <Field label="Recruiter name">
                      <input name="recruiterName" value={details.recruiterName} onChange={updateDetail} placeholder="Priya Sharma" className={inputClass} />
                    </Field>
                    <Field label="Recruiter email" hint="Fills the To field in Gmail or your mail app">
                      <input name="recruiterEmail" type="email" inputMode="email" value={details.recruiterEmail} onChange={updateDetail} placeholder="priya@acme.com" className={inputClass} />
                    </Field>
                  </>
                )}
                <Field label="Notice period" hint="Saved to your details">
                  <input name="noticePeriod" list="notice-options" value={sender.noticePeriod} onChange={updateSender} className={inputClass} />
                  <datalist id="notice-options">
                    {NOTICE_PERIOD_OPTIONS.map((o) => <option key={o} value={o} />)}
                  </datalist>
                </Field>
                <Field label="Experience" hint="Saved to your details">
                  <input name="experience" value={sender.experience} onChange={updateSender} placeholder="3+ years" className={inputClass} />
                </Field>
              </div>

              {!isFollowUp && <ResumeField key={pitch.id} pitch={pitch} hint={`Saved to the ${pitch.name} profile`} />}

              <div className="space-y-2.5">
                {!isFollowUp && (
                  <Checkbox checked={mentionResume} onChange={setMentionResume}>Attach and mention resume</Checkbox>
                )}
                <Checkbox checked={includeLinks} onChange={setIncludeLinks}>Add LinkedIn and GitHub to signature</Checkbox>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 px-3 py-2.5 text-sm">
                <span className="min-w-0 truncate text-zinc-600">
                  Signed as <span className="font-medium text-zinc-900">{sender.name}</span>
                  {sender.phone && <span className="text-zinc-400"> · {sender.phone}</span>}
                </span>
                <button type="button" onClick={() => openProfile('details')} className="shrink-0 font-medium text-zinc-900 underline-offset-4 hover:underline">
                  Edit details
                </button>
              </div>

              {job && <EmailLog entries={job.emailLog} onRemove={(entryId) => onUnlogEmail(job.id, entryId)} />}
            </div>

            {/* Preview */}
            <div className="flex flex-col gap-3 lg:col-span-3">
              {hasPlaceholders && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-inset ring-amber-600/20">
                  <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="flex-1">
                    This email still has <strong>[bracketed]</strong> placeholders. Fill them in your profile, or edit the text below before sending.
                  </span>
                  <button type="button" onClick={() => openProfile('pitches', pitch.id)} className="shrink-0 font-medium underline-offset-4 hover:underline">
                    Fix
                  </button>
                </div>
              )}
              <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-zinc-200">
                <div className="flex items-center gap-3 border-b border-zinc-200 bg-zinc-50 px-3 py-2">
                  <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">Subject</span>
                  <input
                    value={subject}
                    onChange={(e) => setSubjectOverride(e.target.value)}
                    aria-label="Subject"
                    className="min-w-0 flex-1 bg-transparent text-sm font-medium text-zinc-900 focus:outline-none"
                  />
                </div>
                <textarea
                  value={body}
                  onChange={(e) => setBodyOverride(e.target.value)}
                  aria-label="Email body"
                  rows={isFollowUp ? 14 : 22}
                  className="w-full flex-1 resize-y border-0 px-4 py-3 text-sm leading-relaxed text-zinc-800 focus:outline-none focus:ring-0"
                />
                {resume && <AttachmentBar resume={resume} to={to} subject={subject} body={body} />}
                {isEdited && (
                  <div className="flex items-center justify-between gap-3 border-t border-zinc-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    <span>Edited by hand. Changes on the left won&apos;t appear until you reset.</span>
                    <button type="button" onClick={resetEdits} className="inline-flex shrink-0 items-center gap-1 font-medium hover:underline">
                      <FiRotateCcw className="h-3.5 w-3.5" /> Reset
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {profileModal && (
        <ProfileModal
          initialTab={profileModal.tab}
          initialPitchId={profileModal.pitchId}
          onClose={() => setProfileModal(null)}
        />
      )}
    </Modal>
  );
};

export default EmailDrafterModal;
