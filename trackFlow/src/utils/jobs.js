import { v4 as uuidv4 } from 'uuid';
import { downloadJson } from './download';
import { extractProfiles } from './profiles';
import { createStore, readItem, writeItem } from './storage';

export const EXPORT_FILE_TYPE = 'trackflow-export';

// Ordered as a pipeline; this is also the column order on the board.
export const JOB_STATUSES = ['Saved', 'Applied', 'Pending', 'Scheduled', 'Interviewing', 'Offered', 'Rejected', 'Withdrawn'];

// One colour per status, used by badges, board columns and charts.
export const STATUS_STYLES = {
  Saved: { dot: 'bg-teal-500', pill: 'bg-teal-50 text-teal-700 ring-teal-600/20', chart: '#14b8a6' },
  Applied: { dot: 'bg-sky-500', pill: 'bg-sky-50 text-sky-700 ring-sky-600/20', chart: '#0ea5e9' },
  Pending: { dot: 'bg-zinc-400', pill: 'bg-zinc-100 text-zinc-700 ring-zinc-500/20', chart: '#a1a1aa' },
  Scheduled: { dot: 'bg-violet-500', pill: 'bg-violet-50 text-violet-700 ring-violet-600/20', chart: '#8b5cf6' },
  Interviewing: { dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-800 ring-amber-600/20', chart: '#f59e0b' },
  Offered: { dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', chart: '#10b981' },
  Rejected: { dot: 'bg-rose-500', pill: 'bg-rose-50 text-rose-700 ring-rose-600/20', chart: '#f43f5e' },
  Withdrawn: { dot: 'bg-zinc-600', pill: 'bg-zinc-200 text-zinc-700 ring-zinc-600/20', chart: '#52525b' },
  '': { dot: 'bg-zinc-300', pill: 'bg-white text-zinc-500 ring-zinc-300', chart: '#d4d4d8' },
};

// Statuses where you're waiting on the company, so a follow-up can be due.
const AWAITING_STATUSES = new Set(['', 'Applied', 'Pending', 'Scheduled', 'Interviewing']);
export const isAwaiting = (job) => AWAITING_STATUSES.has(job.status);

// Saved jobs, and ones you withdrew from before applying, have no applied date.
export const needsAppliedDate = (status) => !['Saved', 'Withdrawn'].includes(status);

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
  emailLog: [],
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
    emailLog: Array.isArray(job.emailLog) ? job.emailLog.filter(entry => entry && typeof entry === 'object') : [],
  };
};

export const jobsStore = createStore('jobs', (raw) => {
  try {
    const saved = JSON.parse(raw || '[]');
    return Array.isArray(saved) ? saved.map(normalizeJob) : [];
  } catch {
    return [];
  }
});

// ---------- Changes ----------

const isSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Only the fields an edit actually changed, so saving a form doesn't undo changes made
// to the rest of the application while the form was open.
export const getChanges = (original, edited) =>
  Object.fromEntries(Object.entries(edited).filter(([key, value]) => !isSame(value, original[key])));

// Apply changes to a job. A new status or hiring stage counts as progress, which resets the
// follow-up reminder; other edits, like fixing a note, don't.
export const applyChanges = (job, changes) => {
  const now = new Date().toISOString();
  const next = { ...job, ...changes, updatedAt: now };
  if (next.status !== job.status || !isSame(next.hiringStages, job.hiringStages)) next.progressAt = now;
  // Moving a saved job forward means you've applied.
  if (job.status === 'Saved' && needsAppliedDate(next.status) && !next.date) next.date = todayISO();
  return next;
};

// ---------- Sent emails ----------

// entry: { recipient, type, to, pitchName, resumeName }
export const createEmailLogEntry = (entry) => ({ id: uuidv4(), sentAt: new Date().toISOString(), ...entry });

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

// A timestamp's date as 'YYYY-MM-DD' in local time.
export const toLocalISO = (value) => {
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Today's date as 'YYYY-MM-DD' in local time.
export const todayISO = () => toLocalISO(Date.now());

// ---------- Follow-ups ----------

export const FOLLOW_UP_AFTER_DAYS = 7;

// Most recent thing that happened on an application: applying, a hiring stage, a change of
// status or stages, or an email you sent (followedUpAt is from before emails were logged).
// Upcoming stage dates count too, so a job with an interview next week isn't flagged.
export const getLastActivity = (job) => {
  const times = [job.date, job.progressAt, job.followedUpAt, ...job.hiringStages.map(stage => stage.date), ...job.emailLog.map(entry => entry.sentAt)]
    .map(toTime)
    .filter(time => time !== null);
  return times.length ? Math.max(...times) : null;
};

export const getFollowUpDays = (job, now = Date.now()) => {
  if (!isAwaiting(job)) return null;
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

export const getLastExportAt = () => readItem(LAST_EXPORT_KEY);

export const buildExportFile = ({ jobs, sender, pitchProfiles, resumes }) =>
  ({ type: EXPORT_FILE_TYPE, version: 2, jobs, sender, pitchProfiles, resumes });

// Download everything (applications, email profiles and resumes) and remember when, for the backup reminder.
export const exportData = (data) => {
  downloadJson(buildExportFile(data), `trackflow-${todayISO()}.json`);
  const exportedAt = new Date().toISOString();
  writeItem(LAST_EXPORT_KEY, exportedAt);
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
