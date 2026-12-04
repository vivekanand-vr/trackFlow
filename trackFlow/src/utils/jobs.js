import { v4 as uuidv4 } from 'uuid';

export const JOB_STATUSES = ['Applied', 'Paused', 'Interviewing', 'Scheduled', 'Pending', 'Offered', 'Rejected'];

export const createEmptyJob = () => ({
  id: uuidv4(),
  company: '',
  position: '',
  salary: '',
  keySkills: [],
  status: '',
  date: '',
  location: '',
  jobLink: '',
  notes: '',
  recruiterName: '',
  recruiterContact: '',
  hiringStages: [{ type: '', status: '', date: '' }],
});

const looksLikeContact = (token) => token.includes('@') || /\d{5,}/.test(token);

// Older records stored the recruiter as one "Name contact" string in recruiterContact.
// Split those into separate recruiterName / recruiterContact fields.
const splitLegacyRecruiter = (value = '') => {
  const tokens = value.trim().split(/\s+/).filter(Boolean);
  const contactIndex = tokens.findIndex(looksLikeContact);
  if (contactIndex === -1) return { recruiterName: tokens.join(' '), recruiterContact: '' };
  return {
    recruiterName: tokens.filter((_, i) => i !== contactIndex).join(' '),
    recruiterContact: tokens[contactIndex],
  };
};

// Bring a job from any older version (localStorage or an imported file) to the current shape.
export const normalizeJob = (job) => {
  const recruiter = job.recruiterName === undefined
    ? splitLegacyRecruiter(job.recruiterContact)
    : { recruiterName: job.recruiterName || '', recruiterContact: job.recruiterContact || '' };

  return {
    ...createEmptyJob(),
    ...job,
    ...recruiter,
    id: job.id || uuidv4(),
    keySkills: Array.isArray(job.keySkills) ? job.keySkills : [],
    hiringStages: Array.isArray(job.hiringStages) ? job.hiringStages : [],
  };
};

export const loadJobs = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('jobs') || '[]');
    return Array.isArray(saved) ? saved.map(normalizeJob) : [];
  } catch {
    return [];
  }
};

// Parse and validate the contents of an imported JSON file. Throws an Error with a
// readable message if the file isn't a TrackFlow export.
export const parseImportedJobs = (text) => {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("This file isn't valid JSON.");
  }
  if (!Array.isArray(data)) {
    throw new Error('Expected a list of job applications, as created by Export Data.');
  }
  const invalid = data.findIndex(
    (job) => !job || typeof job !== 'object' || typeof job.company !== 'string' || typeof job.position !== 'string'
  );
  if (invalid !== -1) {
    throw new Error(`Entry ${invalid + 1} is missing a company or position.`);
  }
  return data.map(normalizeJob);
};

// Imported jobs replace existing ones with the same id; everything else is kept.
export const mergeJobs = (existing, imported) => {
  const importedIds = new Set(imported.map((job) => job.id));
  return [...existing.filter((job) => !importedIds.has(job.id)), ...imported];
};

// Format a 'YYYY-MM-DD' string as 'DD-MM-YY' without timezone shifts.
export const formatDate = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || '');
  if (!match) return value || '';
  const [, y, m, d] = match;
  return `${d}-${m}-${y.slice(2)}`;
};
