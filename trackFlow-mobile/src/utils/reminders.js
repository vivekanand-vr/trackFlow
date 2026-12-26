// What to be reminded of, and when. Nothing here is stored: the list is worked out from the
// applications each time they change.
import { STAGE_LABELS } from './calendar';
import { getLastActivity, isAwaiting, toTime, FOLLOW_UP_AFTER_DAYS } from './jobs';

const HOUR_MS = 60 * 60 * 1000;
const EVENING = 18; // the day before a stage
const MORNING = 9; // on the day, for a stage without a time
const FOLLOW_UP_HOUR = 10;
// Android allows an app 500 alarms. The list is refreshed whenever the app opens.
const MAX_REMINDERS = 100;

// A local time `days` after a date, whatever the clocks do in between.
const atHour = (time, days, hour) => {
  const d = new Date(time);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, hour).getTime();
};

const nameOf = (job) => `${job.position} at ${job.company}`;

const stageReminders = (job) => job.hiringStages.flatMap(({ type, status, date, time }) => {
  const day = toTime(date);
  if (day === null || ['completed', 'failed'].includes(status)) return [];
  const label = STAGE_LABELS[type] || 'Hiring stage';
  const base = { kind: 'stage', jobId: job.id, body: time ? `${nameOf(job)} · ${time}` : nameOf(job) };
  const reminders = [{ ...base, at: atHour(day, -1, EVENING), title: `${label} tomorrow` }];
  if (time) {
    const [hours, minutes] = time.split(':').map(Number);
    const start = new Date(day);
    start.setHours(hours, minutes);
    reminders.push({ ...base, at: start.getTime() - HOUR_MS, title: `${label} in 1 hour` });
  } else {
    reminders.push({ ...base, at: atHour(day, 0, MORNING), title: `${label} today` });
  }
  return reminders;
});

// 10 am on the day a follow-up becomes due, or the next morning if it's due later than that.
const followUpTime = (job) => {
  const last = isAwaiting(job) ? getLastActivity(job) : null;
  if (last === null) return null;
  const due = last + FOLLOW_UP_AFTER_DAYS * 24 * HOUR_MS;
  const morning = atHour(due, 0, FOLLOW_UP_HOUR);
  return morning >= due ? morning : atHour(due, 1, FOLLOW_UP_HOUR);
};

const listNames = (jobs) => {
  const names = jobs.slice(0, 3).map(job => job.company);
  return jobs.length > 3 ? `${names.join(', ')} and ${jobs.length - 3} more` : names.join(', ').replace(/, ([^,]*)$/, ' and $1');
};

// One reminder a morning, however many applications are due.
const followUpReminders = (jobs) => {
  const byTime = new Map();
  jobs.forEach(job => {
    const at = followUpTime(job);
    if (at !== null) byTime.set(at, [...(byTime.get(at) || []), job]);
  });
  return [...byTime].map(([at, due]) => (due.length === 1
    ? { kind: 'followup', jobId: due[0].id, at, title: `Follow up with ${due[0].company}`, body: `${due[0].position} · no news for ${FOLLOW_UP_AFTER_DAYS} days` }
    : { kind: 'followup', jobId: null, at, title: `Follow up on ${due.length} applications`, body: listNames(due) }));
};

// Upcoming reminders, soonest first: [{ kind, jobId, at, title, body }]
export const buildReminders = (jobs, { stages = true, followUps = true } = {}, now = Date.now()) => [
  ...(stages ? jobs.filter(job => !['Rejected', 'Withdrawn'].includes(job.status)).flatMap(stageReminders) : []),
  ...(followUps ? followUpReminders(jobs) : []),
].filter(reminder => reminder.at > now).sort((a, b) => a.at - b.at).slice(0, MAX_REMINDERS);
