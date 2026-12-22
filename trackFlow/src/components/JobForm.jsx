import { useState } from 'react';
import SkillsInput from './SkillsInput';
import { HiringStageForm } from "./HiringStages";
import Modal from './design/Modal';
import Button from './design/Button';
import Field from './design/Field';
import Select from './design/Select';
import { inputClass } from './design/styles';
import { createEmptyJob, normalizeJob, needsAppliedDate, JOB_STATUSES } from '../utils/jobs';

const MAX_STAGES = 6;
const FORM_ID = 'job-form';

const Section = ({ title, children }) => (
  <section className="space-y-3">
    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{title}</h3>
    {children}
  </section>
);

const JobForm = ({ onSubmit, selectedJobData, onClose }) => {
  // The form is mounted fresh each time it opens, so initial state is enough.
  const [jobData, setJobData] = useState(() =>
    selectedJobData ? normalizeJob(selectedJobData) : createEmptyJob()
  );

  const handleChange = (e) => {
    setJobData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const setStages = (hiringStages) => setJobData(prev => ({ ...prev, hiringStages }));

  const handleSubmit = (e) => {
    e.preventDefault();

    // Untouched stages are dropped; partly filled ones must be completed.
    const stages = jobData.hiringStages.filter(stage => stage.type || stage.status || stage.date);
    if (stages.some(stage => !stage.type || !stage.status || !stage.date)) {
      alert('Please complete or remove the partly filled hiring stages.');
      return;
    }

    onSubmit({
      ...jobData,
      recruiterName: jobData.recruiterName.trim(),
      recruiterContact: jobData.recruiterContact.trim(),
      jobLink: jobData.jobLink.trim(),
      hiringStages: stages,
    });
    onClose();
  };

  return (
    <Modal
      title={selectedJobData ? 'Edit application' : 'New application'}
      description={selectedJobData ? `${selectedJobData.position} at ${selectedJobData.company}` : 'Track a role you have applied for, or save one for later.'}
      size="lg"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form={FORM_ID}>
            {selectedJobData ? 'Save changes' : 'Add application'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="space-y-6">
        <Section title="Role">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Company" required>
              <input name="company" value={jobData.company} onChange={handleChange} maxLength={40} required className={inputClass} placeholder="Acme Corp" />
            </Field>
            <Field label="Position" required>
              <input name="position" value={jobData.position} onChange={handleChange} maxLength={45} required className={inputClass} placeholder="Frontend Engineer" />
            </Field>
            <Field label="CTC (LPA)" hint="Leave empty if it isn't listed">
              <input type="number" inputMode="decimal" name="salary" step="any" value={jobData.salary} onChange={handleChange} min={0} className={inputClass} placeholder="18" />
            </Field>
            <Field label="Location">
              <input name="location" value={jobData.location} onChange={handleChange} maxLength={50} className={inputClass} placeholder="Bengaluru · Remote" />
            </Field>
            <Field label="Status">
              <Select name="status" value={jobData.status} onChange={handleChange}>
                <option value="">No status</option>
                {JOB_STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
              </Select>
            </Field>
            <Field label="Applied on" required={needsAppliedDate(jobData.status)} hint={jobData.status === 'Saved' ? 'Leave empty until you apply' : undefined}>
              <input type="date" name="date" value={jobData.date} onChange={handleChange} required={needsAppliedDate(jobData.status)} className={inputClass} />
            </Field>
            <Field label="Job posting link" className="sm:col-span-2">
              <input type="url" inputMode="url" name="jobLink" value={jobData.jobLink} onChange={handleChange} className={inputClass} placeholder="https://" />
            </Field>
          </div>
        </Section>

        <Section title="Key skills">
          <SkillsInput skills={jobData.keySkills} onSkillsChange={(keySkills) => setJobData(prev => ({ ...prev, keySkills }))} />
        </Section>

        <Section title="Hiring stages">
          <HiringStageForm
            stages={jobData.hiringStages}
            maxStages={MAX_STAGES}
            onChange={setStages}
            onAddStage={() => setStages([...jobData.hiringStages, { type: '', status: '', date: '', time: '' }])}
            onRemoveStage={(index) => setStages(jobData.hiringStages.filter((_, i) => i !== index))}
          />
        </Section>

        <Section title="Recruiter">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Name">
              <input name="recruiterName" value={jobData.recruiterName} onChange={handleChange} maxLength={60} className={inputClass} placeholder="Priya Sharma" />
            </Field>
            <Field label="Email or phone">
              <input name="recruiterContact" value={jobData.recruiterContact} onChange={handleChange} maxLength={100} className={inputClass} placeholder="priya@acme.com" />
            </Field>
          </div>
        </Section>

        <Section title="Notes">
          <textarea
            name="notes"
            value={jobData.notes}
            onChange={handleChange}
            className={inputClass}
            rows="3"
            maxLength={300}
            placeholder="Referral, team, anything worth remembering…"
            aria-label="Notes"
          />
        </Section>
      </form>
    </Modal>
  );
};

export default JobForm;
