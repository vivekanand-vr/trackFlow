import { useEffect, useMemo, useState } from 'react';
import { FiCopy, FiCheck, FiMail, FiRotateCcw, FiChevronDown, FiCheckCircle } from 'react-icons/fi';
import { SiGmail } from 'react-icons/si';
import Modal from '../design/Modal';
import Button from '../design/Button';
import Field from '../design/Field';
import SegmentedControl from '../design/SegmentedControl';
import { inputClass } from '../design/styles';
import {
  TEMPLATES, generateEmail, generateFollowUpEmail, generateReferralEmail, generateReferralFollowUpEmail, suggestTemplate,
} from '../../utils/emailTemplates';
import { needsFollowUp, todayISO, formatDate } from '../../utils/jobs';
import { loadProfile, saveProfile, NOTICE_PERIOD_OPTIONS } from '../../utils/emailProfile';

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

// One generator per recipient × email type.
const GENERATORS = {
  recruiter: { application: generateEmail, followup: generateFollowUpEmail },
  referral: { application: generateReferralEmail, followup: generateReferralFollowUpEmail },
};

const EMAIL_TYPES = [
  { value: 'application', label: 'Application' },
  { value: 'followup', label: 'Follow-up' },
];

const TEMPLATE_OPTIONS = Object.entries(TEMPLATES).map(([value, t]) => ({ value, label: t.label }));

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

const EmailDrafterModal = ({ job, onClose, onMarkFollowedUp }) => {
  const recruiterContact = job?.recruiterContact || '';

  const [emailType, setEmailType] = useState(() => (job && needsFollowUp(job) ? 'followup' : 'application'));
  const [recipient, setRecipient] = useState('recruiter');
  const [template, setTemplate] = useState(() => suggestTemplate(job));
  const [markedOn, setMarkedOn] = useState(job?.followedUpAt || '');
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
  const [profile, setProfile] = useState(loadProfile);
  const [showProfile, setShowProfile] = useState(false);
  const [mentionResume, setMentionResume] = useState(true);
  const [includeLinks, setIncludeLinks] = useState(true);

  // Manual edits to the generated text; null means "use the generated version".
  const [subjectOverride, setSubjectOverride] = useState(null);
  const [bodyOverride, setBodyOverride] = useState(null);
  const [copied, setCopied] = useState('');

  useEffect(() => saveProfile(profile), [profile]);

  const isFollowUp = emailType === 'followup';
  const isReferral = recipient === 'referral';
  const contactName = isReferral ? details.referrerName : details.recruiterName;
  const contactEmail = isReferral ? details.referrerEmail : details.recruiterEmail;

  const generated = useMemo(
    () => GENERATORS[recipient][emailType]({
      template,
      ...details,
      recruiterName: contactName,
      profile,
      mentionResume,
      includeLinks,
    }),
    [recipient, emailType, template, details, contactName, profile, mentionResume, includeLinks]
  );

  const subject = subjectOverride ?? generated.subject;
  const body = bodyOverride ?? generated.body;
  const isEdited = subjectOverride !== null || bodyOverride !== null;

  const updateDetail = (e) => setDetails((d) => ({ ...d, [e.target.name]: e.target.value }));
  const updateProfile = (e) => setProfile((p) => ({ ...p, [e.target.name]: e.target.value }));

  const resetEdits = () => {
    setSubjectOverride(null);
    setBodyOverride(null);
  };

  const handleMarkFollowedUp = () => {
    const today = todayISO();
    onMarkFollowedUp(job, today);
    setMarkedOn(today);
  };

  const handleCopy = async (key, text) => {
    await copyText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 1500);
  };

  const to = contactEmail.trim();
  const mailtoHref = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const markAction = job && onMarkFollowedUp && isFollowUp && (
    markedOn === todayISO() ? (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600">
        <FiCheckCircle className="h-4 w-4" /> <span className="hidden sm:inline">Followed up today</span>
      </span>
    ) : (
      <Button
        size="sm"
        onClick={handleMarkFollowedUp}
        title={markedOn ? `Last followed up ${formatDate(markedOn)}` : 'Resets the follow-up reminder for this job'}
      >
        <FiCheckCircle className="h-4 w-4" /> <span className="hidden sm:inline">Mark as followed up</span><span className="sm:hidden">Done</span>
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
      footer={
        <>
          <CopyButton copied={copied === 'subject'} onCopy={() => handleCopy('subject', subject)} label="Subject" />
          <CopyButton copied={copied === 'body'} onCopy={() => handleCopy('body', body)} label="Body" />
          <Button as="a" size="sm" href={mailtoHref} className="flex-1 sm:flex-none">
            <FiMail className="h-4 w-4" /> Mail app
          </Button>
          <Button as="a" size="sm" href={gmailHref} target="_blank" rel="noopener noreferrer" className="flex-1 sm:flex-none">
            <SiGmail className="h-4 w-4" /> Gmail
          </Button>
          <CopyButton
            variant="primary"
            copied={copied === 'all'}
            onCopy={() => handleCopy('all', `Subject: ${subject}\n\n${body}`)}
            label="Copy email"
          />
        </>
      }
    >
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          <SegmentedControl label="Recipient" options={RECIPIENTS} value={recipient} onChange={(v) => { setRecipient(v); resetEdits(); }} />
          <SegmentedControl label="Email type" options={EMAIL_TYPES} value={emailType} onChange={(v) => { setEmailType(v); resetEdits(); }} />
        </div>
        <div className="lg:flex-1">
          <SegmentedControl
            label="Role focus"
            options={TEMPLATE_OPTIONS}
            value={template}
            onChange={(v) => { setTemplate(v); resetEdits(); }}
            fullWidth
            stackOnMobile
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Inputs */}
        <div className="space-y-4 lg:col-span-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Position">
              <input name="position" value={details.position} onChange={updateDetail} placeholder={TEMPLATES[template].defaultRole} className={inputClass} />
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
                    <input name="relationship" value={details.relationship} onChange={updateDetail} placeholder="We studied together at KLE Institute of Technology" className={inputClass} />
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
            <Field label="Notice period">
              <input name="noticePeriod" list="notice-options" value={profile.noticePeriod} onChange={updateProfile} className={inputClass} />
              <datalist id="notice-options">
                {NOTICE_PERIOD_OPTIONS.map((o) => <option key={o} value={o} />)}
              </datalist>
            </Field>
            <Field label="Experience">
              <input name="experience" value={profile.experience} onChange={updateProfile} placeholder="2+ years" className={inputClass} />
            </Field>
            <Field label="Portfolio" className="sm:col-span-2">
              <input name="portfolio" inputMode="url" value={profile.portfolio} onChange={updateProfile} className={inputClass} />
            </Field>
          </div>

          <div className="space-y-2.5">
            {!isFollowUp && (
              <Checkbox checked={mentionResume} onChange={setMentionResume}>Mention attached resume</Checkbox>
            )}
            <Checkbox checked={includeLinks} onChange={setIncludeLinks}>Add LinkedIn and GitHub to signature</Checkbox>
          </div>

          <div className="rounded-lg border border-zinc-200">
            <button
              type="button"
              onClick={() => setShowProfile((s) => !s)}
              aria-expanded={showProfile}
              className="flex w-full items-center justify-between px-3 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Signature details
              <FiChevronDown className={`h-4 w-4 text-zinc-400 transition-transform ${showProfile ? 'rotate-180' : ''}`} />
            </button>
            {showProfile && (
              <div className="grid grid-cols-1 gap-4 border-t border-zinc-200 p-3 sm:grid-cols-2">
                <Field label="Name">
                  <input name="name" value={profile.name} onChange={updateProfile} className={inputClass} />
                </Field>
                <Field label="Phone" hint="Saved only in this browser">
                  <input name="phone" type="tel" value={profile.phone} onChange={updateProfile} placeholder="+91" className={inputClass} />
                </Field>
                <Field label="LinkedIn">
                  <input name="linkedin" value={profile.linkedin} onChange={updateProfile} className={inputClass} />
                </Field>
                <Field label="GitHub">
                  <input name="github" value={profile.github} onChange={updateProfile} className={inputClass} />
                </Field>
              </div>
            )}
          </div>
        </div>

        {/* Preview */}
        <div className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 lg:col-span-3">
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
    </Modal>
  );
};

export default EmailDrafterModal;
