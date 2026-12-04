import { useEffect, useMemo, useState } from 'react';
import { IoClose } from 'react-icons/io5';
import { FiCopy, FiCheck, FiMail, FiRotateCcw, FiChevronDown, FiChevronUp, FiCheckCircle } from 'react-icons/fi';
import { SiGmail } from 'react-icons/si';
import { TEMPLATES, generateEmail, generateFollowUpEmail, suggestTemplate } from '../../utils/emailTemplates';
import { needsFollowUp, todayISO, formatDate } from '../../utils/jobs';
import { loadProfile, saveProfile, NOTICE_PERIOD_OPTIONS } from '../../utils/emailProfile';

const inputClass =
  'w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-maroon-500 text-sm';

const Field = ({ label, children, hint }) => (
  <label className="block">
    <span className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide">{label}</span>
    {children}
    {hint && <span className="block text-xs text-gray-400 mt-1">{hint}</span>}
  </label>
);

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

const EMAIL_TYPES = [
  { value: 'application', label: 'Application' },
  { value: 'followup', label: 'Follow-up' },
];

const EmailDrafterModal = ({ job, onClose, onMarkFollowedUp }) => {
  const recruiterContact = job?.recruiterContact || '';

  const [emailType, setEmailType] = useState(() => (job && needsFollowUp(job) ? 'followup' : 'application'));
  const [template, setTemplate] = useState(() => suggestTemplate(job));
  const [markedOn, setMarkedOn] = useState(job?.followedUpAt || '');
  const [details, setDetails] = useState({
    position: job?.position || '',
    company: job?.company || '',
    jobLink: job?.jobLink || '',
    appliedOn: job?.date || '',
    recruiterName: job?.recruiterName || '',
    recruiterEmail: recruiterContact.includes('@') ? recruiterContact : '',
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

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const isFollowUp = emailType === 'followup';
  const generated = useMemo(
    () => (isFollowUp
      ? generateFollowUpEmail({ template, ...details, profile, includeLinks })
      : generateEmail({ template, ...details, profile, mentionResume, includeLinks })),
    [isFollowUp, template, details, profile, mentionResume, includeLinks]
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

  const to = details.recruiterEmail.trim();
  const mailtoHref = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const CopyButton = ({ id, text, label }) => (
    <button
      type="button"
      onClick={() => handleCopy(id, text)}
      className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-md border-2 border-black bg-white hover:bg-[#640d14] hover:text-white hover:border-white transition-colors"
    >
      {copied === id ? <FiCheck className="text-green-600" /> : <FiCopy />}
      {copied === id ? 'Copied!' : label}
    </button>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 overflow-y-auto z-50 py-8 px-4" onMouseDown={onClose}>
      <div
        className="relative mx-auto max-w-6xl bg-white rounded-lg shadow-xl p-6 font-poppins"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Email Drafter</h2>
            <p className="text-sm text-gray-500">
              {job ? `Drafting for ${job.company}. ` : ''}Fill in the details, then copy the email and send it yourself.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {job && onMarkFollowedUp && isFollowUp && (
              markedOn === todayISO() ? (
                <span className="flex items-center gap-1.5 text-sm text-green-700 font-semibold">
                  <FiCheckCircle /> Followed up today
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleMarkFollowedUp}
                  title={markedOn ? `Last followed up ${formatDate(markedOn)}` : 'Resets the follow-up reminder for this job'}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-md border-2 border-green-700 text-green-700 hover:bg-green-700 hover:text-white transition-colors"
                >
                  <FiCheckCircle /> Mark as followed up
                </button>
              )
            )}
            <button onClick={onClose} className="text-gray-500 hover:text-gray-800" aria-label="Close">
              <IoClose size={28} />
            </button>
          </div>
        </div>

        {/* Email type */}
        <div className="inline-flex rounded-md border-2 border-[#640d14] overflow-hidden mb-3" role="tablist">
          {EMAIL_TYPES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={emailType === value}
              onClick={() => { setEmailType(value); resetEdits(); }}
              className={`px-4 py-1.5 text-sm font-semibold transition-colors ${
                emailType === value ? 'bg-[#640d14] text-white' : 'bg-white text-[#640d14] hover:bg-rose-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Template selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-6">
          {Object.entries(TEMPLATES).map(([key, t]) => (
            <button
              key={key}
              type="button"
              onClick={() => { setTemplate(key); resetEdits(); }}
              className={`px-4 py-2.5 rounded-md border-2 font-semibold text-sm transition-colors ${
                template === key
                  ? 'bg-[#640d14] text-white border-[#640d14]'
                  : 'bg-white text-gray-800 border-gray-300 hover:border-[#640d14]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Inputs */}
          <div className="lg:col-span-2 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Position">
                <input name="position" value={details.position} onChange={updateDetail} placeholder={TEMPLATES[template].defaultRole} className={inputClass} />
              </Field>
              <Field label="Company">
                <input name="company" value={details.company} onChange={updateDetail} placeholder="Acme Corp" className={inputClass} />
              </Field>
            </div>
            <Field label="Job link">
              <input name="jobLink" value={details.jobLink} onChange={updateDetail} placeholder="https://..." className={inputClass} />
            </Field>
            {isFollowUp && (
              <Field label="Applied on">
                <input type="date" name="appliedOn" value={details.appliedOn} onChange={updateDetail} className={inputClass} />
              </Field>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Recruiter name">
                <input name="recruiterName" value={details.recruiterName} onChange={updateDetail} placeholder="Priya Sharma" className={inputClass} />
              </Field>
              <Field label="Recruiter email" hint="Used only by the Gmail / mail app buttons">
                <input name="recruiterEmail" value={details.recruiterEmail} onChange={updateDetail} placeholder="priya@acme.com" className={inputClass} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Notice period">
                <input name="noticePeriod" list="notice-options" value={profile.noticePeriod} onChange={updateProfile} className={inputClass} />
                <datalist id="notice-options">
                  {NOTICE_PERIOD_OPTIONS.map((o) => <option key={o} value={o} />)}
                </datalist>
              </Field>
              <Field label="Experience">
                <input name="experience" value={profile.experience} onChange={updateProfile} placeholder="2+ years" className={inputClass} />
              </Field>
            </div>
            <Field label="Portfolio link">
              <input name="portfolio" value={profile.portfolio} onChange={updateProfile} className={inputClass} />
            </Field>

            <div className="flex flex-col gap-2 text-sm text-gray-700">
              {!isFollowUp && (
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={mentionResume} onChange={(e) => setMentionResume(e.target.checked)} />
                  Mention attached resume
                </label>
              )}
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={includeLinks} onChange={(e) => setIncludeLinks(e.target.checked)} />
                Add LinkedIn and GitHub to the signature
              </label>
            </div>

            {/* Saved profile */}
            <div className="border rounded-md">
              <button
                type="button"
                onClick={() => setShowProfile((s) => !s)}
                className="w-full flex items-center justify-between px-3 py-2 text-sm font-semibold text-gray-700"
              >
                Your signature details
                {showProfile ? <FiChevronUp /> : <FiChevronDown />}
              </button>
              {showProfile && (
                <div className="px-3 pb-3 space-y-3">
                  <Field label="Name">
                    <input name="name" value={profile.name} onChange={updateProfile} className={inputClass} />
                  </Field>
                  <Field label="Phone" hint="Saved only in this browser">
                    <input name="phone" value={profile.phone} onChange={updateProfile} placeholder="+91-..." className={inputClass} />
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
          <div className="lg:col-span-3 flex flex-col gap-3">
            <Field label="Subject">
              <input
                value={subject}
                onChange={(e) => setSubjectOverride(e.target.value)}
                className={`${inputClass} font-medium`}
              />
            </Field>
            <Field label="Body">
              <textarea
                value={body}
                onChange={(e) => setBodyOverride(e.target.value)}
                rows={isFollowUp ? 14 : 22}
                className={`${inputClass} leading-relaxed font-sans resize-y`}
              />
            </Field>

            {isEdited && (
              <div className="flex items-center justify-between text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-3 py-2">
                <span>You&apos;ve edited the draft by hand, so changes to the fields on the left won&apos;t show up here.</span>
                <button onClick={resetEdits} className="flex items-center gap-1 font-semibold hover:underline ml-3 shrink-0">
                  <FiRotateCcw /> Reset
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-2 justify-end">
              <CopyButton id="subject" text={subject} label="Copy subject" />
              <CopyButton id="body" text={body} label="Copy body" />
              <CopyButton id="all" text={`Subject: ${subject}\n\n${body}`} label="Copy all" />
              <a
                href={gmailHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-md border-2 border-black bg-white hover:bg-[#640d14] hover:text-white hover:border-white transition-colors"
              >
                <SiGmail /> Open in Gmail
              </a>
              <a
                href={mailtoHref}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-md border-2 border-black bg-white hover:bg-[#640d14] hover:text-white hover:border-white transition-colors"
              >
                <FiMail /> Mail app
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailDrafterModal;
