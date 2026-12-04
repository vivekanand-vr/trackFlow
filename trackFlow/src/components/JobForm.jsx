import { useState } from 'react';
import SkillsInput from './SkillsInput';
import { HiringStageForm } from "./HiringStages";
import { createEmptyJob, normalizeJob, JOB_STATUSES } from '../utils/jobs';

const MAX_STAGES = 6;
const inputClass = "p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500";

const JobForm = ({ onSubmit, selectedJobData, onClose }) => {
  // The form is mounted fresh each time it opens, so initial state is enough.
  const [jobData, setJobData] = useState(() =>
    selectedJobData ? normalizeJob(selectedJobData) : createEmptyJob()
  );

  const handleChange = (e) => {
    setJobData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSkillsChange = (newSkills) => {
    setJobData(prev => ({ ...prev, keySkills: newSkills }));
  };

  const handleHiringStagesChange = (newStages) => {
    setJobData(prev => ({ ...prev, hiringStages: newStages }));
  };

  const handleAddStage = () => {
    if (jobData.hiringStages.length < MAX_STAGES) {
      handleHiringStagesChange([...jobData.hiringStages, { type: '', status: '', date: '' }]);
    }
  };

  const handleRemoveStage = (index) => {
    handleHiringStagesChange(jobData.hiringStages.filter((_, i) => i !== index));
  };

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
    <div className="fixed inset-0 bg-gray-800 bg-opacity-50 overflow-y-auto h-full w-full z-50" id="my-modal">
      <div className="relative top-10 mx-auto mb-10 p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
        <div className="flex justify-between items-center pb-3">
          <p className="text-3xl mx-auto font-semibold text-gray-800">
            {selectedJobData ? 'Update Job' : 'Add New Job'}
          </p>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600" aria-label="Close">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              name="company"
              placeholder="Company"
              value={jobData.company}
              onChange={handleChange}
              maxLength={40}
              required
              className={inputClass}
            />

            <input
              type="text"
              name="position"
              placeholder="Position"
              value={jobData.position}
              onChange={handleChange}
              required
              maxLength={45}
              className={inputClass}
            />

            <input
              type="number"
              name="salary"
              step="any"
              placeholder="Salary/CTC (LPA)"
              value={jobData.salary}
              onChange={handleChange}
              min={1}
              max={50}
              required
              className={inputClass}
            />

            <input
              type="text"
              name="location"
              placeholder="Location"
              value={jobData.location}
              maxLength={50}
              onChange={handleChange}
              className={inputClass}
            />

            <input
              type="url"
              name="jobLink"
              placeholder="Job Posting Link (optional)"
              value={jobData.jobLink}
              onChange={handleChange}
              className={`md:col-span-2 ${inputClass}`}
            />

            {/* Hiring Stages Section */}
            <div className="md:col-span-2">
              <h2 className="mb-2 font-semibold">Hiring Stages</h2>
              <HiringStageForm
                stages={jobData.hiringStages}
                maxStages={MAX_STAGES}
                onChange={handleHiringStagesChange}
                onAddStage={handleAddStage}
                onRemoveStage={handleRemoveStage}
              />
            </div>

            <div className="md:col-span-2">
              <h2 className="ml-1 mb-2 font-semibold">Key Skills</h2>
              <SkillsInput
                skills={jobData.keySkills}
                onSkillsChange={handleSkillsChange}
              />
            </div>

            <select
              name="status"
              value={jobData.status}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">Overall Status</option>
              {JOB_STATUSES.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>

            <input
              type="date"
              name="date"
              value={jobData.date}
              onChange={handleChange}
              required
              className={inputClass}
            />

            <div className="md:col-span-2">
              <h2 className="mb-2 font-semibold">Recruiter Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  name="recruiterName"
                  placeholder="Recruiter Name"
                  maxLength={60}
                  value={jobData.recruiterName}
                  onChange={handleChange}
                  className={inputClass}
                />
                <input
                  type="text"
                  name="recruiterContact"
                  placeholder="Recruiter Contact (Email/Phone)"
                  maxLength={100}
                  value={jobData.recruiterContact}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <textarea
                name="notes"
                placeholder="Additional Notes"
                value={jobData.notes}
                onChange={handleChange}
                className={`w-full ${inputClass}`}
                rows="3"
                maxLength={300}
              ></textarea>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
            >
              {selectedJobData ? 'Update' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default JobForm;
