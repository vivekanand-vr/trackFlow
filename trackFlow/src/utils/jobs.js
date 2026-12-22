import { v4 as uuidv4 } from 'uuid';
import { downloadJson } from './download';
import { extractProfiles } from './profiles';

export const EXPORT_FILE_TYPE = 'trackflow-export';

// Ordered as a pipeline; this is also the column order on the board.
export const JOB_STATUSES = ['Applied', 'Pending', 'Scheduled', 'Interviewing', 'Offered', 'Rejected'];

// One colour per status, used by badges, board columns and charts.
export const STATUS_STYLES = {
  Applied: { dot: 'bg-sky-500', pill: 'bg-sky-50 text-sky-700 ring-sky-600/20', chart: '#0ea5e9' },
  Pending: { dot: 'bg-zinc-400', pill: 'bg-zinc-100 text-zinc-700 ring-zinc-500/20', chart: '#a1a1aa' },
  Scheduled: { dot: 'bg-violet-500', pill: 'bg-violet-50 text-violet-700 ring-violet-600/20', chart: '#8b5cf6' },
  Interviewing: { dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-800 ring-amber-600/20', chart: '#f59e0b' },
  Offered: { dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', chart: '#10b981' },
  Rejected: { dot: 'bg-rose-500', pill: 'bg-rose-50 text-rose-700 ring-rose-600/20', chart: '#f43f5e' },
  '': { dot: 'bg-zinc-300', pill: 'bg-white text-zinc-500 ring-zinc-300', chart: '#d4d4d8' },
};

// Statuses that no longer exist, mapped to their replacement.
const RETIRED_STATUSES = { Paused: 'Pending' };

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
    status: RETIRED_STATUSES[job.status] ?? job.status ?? '',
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

const validateJobs = (list) => {
  const invalid = list.findIndex(
    (job) => !job || typeof job !== 'object' || typeof job.company !== 'string' || typeof job.position !== 'string'
  );
  if (invalid !== -1) {
    throw new Error(`Entry ${invalid + 1} is missing a company or position.`);
  }
  return list.map(normalizeJob);
};

// Parse and validate an imported JSON file. Accepts:
//   • a full export: { jobs, sender, pitchProfiles, resumes }
//   • an older export: a plain list of jobs
//   • a profiles file: { sender, pitchProfiles, resumes }
// Returns { jobs: [...] | null, profiles: { sender, pitchProfiles, resumes } | null }.
// Throws an Error with a readable message if the file isn't a TrackFlow file.
export const parseImportFile = (text) => {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("This file isn't valid JSON.");
  }
  if (Array.isArray(data)) return { jobs: validateJobs(data), profiles: null };

  const jobs = data && Array.isArray(data.jobs) ? validateJobs(data.jobs) : null;
  const profiles = extractProfiles(data);
  if (!jobs && !profiles) {
    throw new Error('Expected a TrackFlow export or profiles file.');
  }
  return { jobs, profiles };
};

// Imported jobs replace existing ones with the same id; everything else is kept.
export const mergeJobs = (existing, imported) => {
  const importedIds = new Set(imported.map((job) => job.id));
  return [...existing.filter((job) => !importedIds.has(job.id)), ...imported];
};

// ---------- Dates ----------

const DAY_MS = 24 * 60 * 60 * 1000;

// Parse 'YYYY-MM-DD' as a local date (not UTC) and full ISO strings as-is.
export const toTime = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).getTime();
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : time;
};

export const daysSince = (value, now = Date.now()) => {
  const time = typeof value === 'number' ? value : toTime(value);
  return time === null ? null : Math.floor((now - time) / DAY_MS);
};

// Today's date as 'YYYY-MM-DD' in local time.
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// ---------- Follow-ups ----------

export const FOLLOW_UP_AFTER_DAYS = 7;
// Statuses where you're waiting on the company. Offered and Rejected never need a nudge.
const AWAITING_STATUSES = new Set(['', 'Applied', 'Pending', 'Scheduled', 'Interviewing']);

// Most recent thing that happened on an application: applying, a hiring stage,
// an edit, or a follow-up you sent. Upcoming stage dates count too, so a job with
// an interview next week isn't flagged.
export const getLastActivity = (job) => {
  const times = [job.date, job.updatedAt, job.followedUpAt, ...job.hiringStages.map(stage => stage.date)]
    .map(toTime)
    .filter(time => time !== null);
  return times.length ? Math.max(...times) : null;
};

export const getFollowUpDays = (job, now = Date.now()) => {
  if (!AWAITING_STATUSES.has(job.status)) return null;
  const last = getLastActivity(job);
  if (last === null) return null;
  const days = daysSince(last, now);
  return days >= FOLLOW_UP_AFTER_DAYS ? days : null;
};

export const needsFollowUp = (job, now) => getFollowUpDays(job, now) !== null;

// ---------- Search ----------

export const matchesQuery = (job, query) => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [job.company, job.position, job.location, job.recruiterName, job.notes, ...job.keySkills]
    .some(value => (value || '').toLowerCase().includes(q));
};

// ---------- Backups ----------

const LAST_EXPORT_KEY = 'lastExportAt';
export const BACKUP_REMINDER_DAYS = 7;

export const getLastExportAt = () => localStorage.getItem(LAST_EXPORT_KEY);

// Download everything (applications, email profiles and resumes) and remember when, for the backup reminder.
export const exportData = ({ jobs, sender, pitchProfiles, resumes }) => {
  downloadJson({ type: EXPORT_FILE_TYPE, version: 2, jobs, sender, pitchProfiles, resumes }, `trackflow-${todayISO()}.json`);
  const exportedAt = new Date().toISOString();
  localStorage.setItem(LAST_EXPORT_KEY, exportedAt);
  return exportedAt;
};

// Human-friendly "today", "yesterday", "5 days ago".
export const relativeDays = (days) => {
  if (days === null) return 'never';
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
};

// Format a 'YYYY-MM-DD' string as 'DD-MM-YY' without timezone shifts.
export const formatDate = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || '');
  if (!match) return value || '';
  const [, y, m, d] = match;
  return `${d}-${m}-${y.slice(2)}`;
};
