import Field from '../design/Field';
import { inputClass } from '../design/styles';
import { useProfiles } from '../../utils/profilesContext';
import { NOTICE_PERIOD_OPTIONS } from '../../utils/profiles';

// "Your details": who the emails are from. Saved as you type.
const SenderForm = () => {
  const { sender, setSender } = useProfiles();
  const update = (e) => setSender(prev => ({ ...prev, [e.target.name]: e.target.value }));

  return (
    <div className="space-y-6">
      <p className="text-sm text-zinc-500">
        Used in every email&apos;s signature and introduction. Saved automatically in this browser and included when you export.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Full name" required>
          <input name="name" value={sender.name} onChange={update} autoComplete="name" placeholder="Alex Morgan" className={inputClass} />
        </Field>
        <Field label="Phone" hint="Optional. Shown under your name in the signature">
          <input name="phone" type="tel" value={sender.phone} onChange={update} autoComplete="tel" placeholder="+91 98765 43210" className={inputClass} />
        </Field>
        <Field label="Experience" required hint={'Fills {experience} in your pitch, e.g. "3+ years"'}>
          <input name="experience" value={sender.experience} onChange={update} placeholder="3+ years" className={inputClass} />
        </Field>
        <Field label="Notice period" hint="You can still change it per email">
          <input name="noticePeriod" list="profile-notice-options" value={sender.noticePeriod} onChange={update} className={inputClass} />
          <datalist id="profile-notice-options">
            {NOTICE_PERIOD_OPTIONS.map(o => <option key={o} value={o} />)}
          </datalist>
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Portfolio" className="sm:col-span-2">
          <input name="portfolio" type="url" inputMode="url" value={sender.portfolio} onChange={update} placeholder="https://" className={inputClass} />
        </Field>
        <Field label="LinkedIn">
          <input name="linkedin" type="url" inputMode="url" value={sender.linkedin} onChange={update} placeholder="https://www.linkedin.com/in/…" className={inputClass} />
        </Field>
        <Field label="GitHub">
          <input name="github" type="url" inputMode="url" value={sender.github} onChange={update} placeholder="https://github.com/…" className={inputClass} />
        </Field>
      </div>
    </div>
  );
};

export default SenderForm;
