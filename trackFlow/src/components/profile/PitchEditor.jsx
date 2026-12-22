import { useMemo, useState } from 'react';
import { FiPlus, FiTrash2, FiAlertTriangle, FiChevronDown } from 'react-icons/fi';
import ResumeField from './ResumeField';
import Field from '../design/Field';
import Button from '../design/Button';
import ChipsInput from '../design/ChipsInput';
import SegmentedControl from '../design/SegmentedControl';
import { inputClass } from '../design/styles';
import { useProfiles } from '../../utils/profilesContext';
import { MAX_HIGHLIGHTS, EXPERIENCE_TOKEN, hasPlaceholders } from '../../utils/profiles';
import { GENERATORS } from '../../utils/emailTemplates';

const PREVIEW_TYPES = [
  { value: 'application', label: 'Application' },
  { value: 'followup', label: 'Follow-up' },
];

// A sample job for the preview, so the email reads like a real one.
const sampleFor = (pitch) => ({
  position: pitch.defaultRole,
  company: 'Acme',
  recruiterName: 'Priya',
  appliedOn: '',
  jobLink: '',
});

const Preview = ({ pitch }) => {
  const { sender } = useProfiles();
  const [type, setType] = useState('application');
  const email = useMemo(
    () => GENERATORS.recruiter[type]({ pitch, sender, ...sampleFor(pitch) }),
    [type, pitch, sender]
  );

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-3 py-2">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">Preview · sample job at Acme</span>
        <SegmentedControl label="Preview email type" options={PREVIEW_TYPES} value={type} onChange={setType} />
      </div>
      <div className="px-4 py-3">
        <p className="text-sm font-medium text-zinc-900">{email.subject}</p>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">{email.body}</p>
      </div>
    </div>
  );
};

// Edits one pitch profile. Every change is saved straight away.
const PitchEditor = ({ pitch }) => {
  const { upsertPitch } = useProfiles();
  const [showPreview, setShowPreview] = useState(false);
  const set = (field, value) => upsertPitch({ ...pitch, [field]: value });
  const onText = (e) => set(e.target.name, e.target.value);

  const setHighlight = (index, value) => set('highlights', pitch.highlights.map((h, i) => (i === index ? value : h)));
  const removeHighlight = (index) => set('highlights', pitch.highlights.filter((_, i) => i !== index));
  const addHighlight = () => set('highlights', [...pitch.highlights, '']);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="space-y-5">
        {hasPlaceholders(pitch) && (
          <div className="flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-inset ring-amber-600/20">
            <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Replace the <strong>[bracketed]</strong> text with your own before sending emails from this profile.</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Profile name" required>
            <input name="name" value={pitch.name} onChange={onText} placeholder="Backend (Java / Node.js)" className={inputClass} />
          </Field>
          <Field label="Default job title" hint="Used when the email has no position">
            <input name="defaultRole" value={pitch.defaultRole} onChange={onText} placeholder="Backend Engineer" className={inputClass} />
          </Field>
          <Field label="Subject tag" hint='Follows your experience in the subject: "3+ years Java & Node.js"' className="sm:col-span-2">
            <input name="subjectTag" value={pitch.subjectTag} onChange={onText} placeholder="Java & Node.js" className={inputClass} />
          </Field>
        </div>

        <ResumeField pitch={pitch} hint="Attached to emails written from this profile. Stored in this browser and included when you export." />

        <Field label="Introduction" hint={`One or two sentences about you. ${EXPERIENCE_TOKEN} is replaced with your experience.`}>
          <textarea name="intro" value={pitch.intro} onChange={onText} rows={3} className={inputClass} />
        </Field>

        <div>
          <span className="mb-1.5 block text-sm font-medium text-zinc-700">Highlights</span>
          <p className="mb-2 text-xs text-zinc-500">
            Up to {MAX_HIGHLIGHTS}. Lead with what you did and its result, e.g. &ldquo;Rebuilt the checkout flow, cutting load times by 40%.&rdquo; Referral emails use the first three.
          </p>
          <ol className="space-y-2">
            {pitch.highlights.map((highlight, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="mt-2 w-4 shrink-0 text-right text-xs tabular-nums text-zinc-400">{index + 1}</span>
                <textarea
                  value={highlight}
                  onChange={(e) => setHighlight(index, e.target.value)}
                  rows={3}
                  aria-label={`Highlight ${index + 1}`}
                  className={inputClass}
                />
                <Button variant="ghost" size="icon" onClick={() => removeHighlight(index)} aria-label={`Remove highlight ${index + 1}`} className="mt-1 hover:!text-red-600">
                  <FiTrash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ol>
          {pitch.highlights.length < MAX_HIGHLIGHTS && (
            <Button size="sm" onClick={addHighlight} className="mt-2">
              <FiPlus className="h-4 w-4" /> Add highlight
            </Button>
          )}
        </div>

        <Field label="Follow-up summary" hint={'One sentence for follow-ups, after "As a quick reminder,". Start with "I\'m…"'}>
          <textarea name="summary" value={pitch.summary} onChange={onText} rows={2} className={inputClass} />
        </Field>

        <Field label="Keywords" hint="Matched against a job's position and key skills to pick this profile automatically">
          <ChipsInput
            values={pitch.keywords}
            onChange={(keywords) => set('keywords', keywords)}
            placeholder="e.g. java, react, data — press Enter after each"
            ariaLabel="Keywords"
          />
        </Field>
      </div>

      {/* Preview: always visible beside the form on large screens, collapsible below it on phones */}
      <div className="lg:sticky lg:top-0 lg:self-start">
        <button
          type="button"
          onClick={() => setShowPreview(v => !v)}
          aria-expanded={showPreview}
          className="mb-2 inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-sm font-medium text-zinc-700 hover:bg-zinc-100 lg:hidden"
        >
          <FiChevronDown className={`h-4 w-4 transition-transform ${showPreview ? 'rotate-180' : ''}`} />
          {showPreview ? 'Hide' : 'Show'} email preview
        </button>
        <div className={showPreview ? 'block' : 'hidden lg:block'}>
          <Preview pitch={pitch} />
        </div>
      </div>
    </div>
  );
};

export default PitchEditor;
