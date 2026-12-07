// Calendar export for hiring stages and follow-up reminders.
// Three targets, all without a backend:
//   • Google Calendar link: browser on desktop, the Google Calendar app on phones
//   • Outlook link: Outlook.com / Microsoft 365 on the web
//   • .ics file: Apple Calendar (macOS and iPhone), Outlook desktop and most Android calendar apps

import { getLastActivity, FOLLOW_UP_AFTER_DAYS, needsFollowUp, toTime, todayISO } from './jobs';

export const STAGE_LABELS = {
  aptitude: 'Aptitude Test',
  online_assessment: 'Online Assessment',
  assignment: 'Practical Assignment',
  interview: 'Interview',
  managerial_interview: 'Managerial Interview',
  hr_round: 'HR Interview',
};

const DEFAULT_DURATION_MIN = 60;
const DAY_MS = 24 * 60 * 60 * 1000;

const pad = (n) => String(n).padStart(2, '0');

// Date -> 'YYYYMMDDTHHMMSSZ' (UTC)
const toUtcStamp = (date) =>
  `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;

// 'YYYY-MM-DD' -> 'YYYYMMDD'
const compactDate = (iso) => iso.replace(/-/g, '');

// 'YYYY-MM-DD' -> the following day as 'YYYY-MM-DD' (all-day events end the next day)
const nextDay = (iso) => {
  const d = new Date(toTime(iso) + DAY_MS);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const localDateTime = (date, time) => {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm);
};

const describeJob = (job) => [
  `${job.position} at ${job.company}`,
  job.jobLink && `Job posting: ${job.jobLink}`,
  (job.recruiterName || job.recruiterContact) && `Recruiter: ${[job.recruiterName, job.recruiterContact].filter(Boolean).join(' · ')}`,
].filter(Boolean);

// ---------- Events ----------

// A calendar event for one hiring stage, or null if the stage has no date.
export const buildStageEvent = (job, stage, index) => {
  if (!stage.date) return null;
  const label = STAGE_LABELS[stage.type] || 'Hiring stage';
  const base = {
    uid: `${job.id}-stage-${index}@trackflow`,
    title: `${label} · ${job.company}`,
    description: [
      `Stage ${index + 1} of ${job.hiringStages.length}: ${label}`,
      ...describeJob(job),
      '',
      'Added from TrackFlow',
    ].join('\n'),
    location: job.location || '',
  };

  if (stage.time) {
    const start = localDateTime(stage.date, stage.time);
    return { ...base, allDay: false, start, end: new Date(start.getTime() + DEFAULT_DURATION_MIN * 60 * 1000) };
  }
  return { ...base, allDay: true, startDate: stage.date, endDate: nextDay(stage.date) };
};

// An all-day reminder to follow up, on the day the follow-up is due (today if it's already overdue).
export const buildFollowUpEvent = (job) => {
  const last = getLastActivity(job);
  if (last === null) return null;
  const dueTime = Math.max(last + FOLLOW_UP_AFTER_DAYS * DAY_MS, toTime(todayISO()));
  const due = new Date(dueTime);
  const date = `${due.getFullYear()}-${pad(due.getMonth() + 1)}-${pad(due.getDate())}`;
  return {
    uid: `${job.id}-followup-${date}@trackflow`,
    title: `Follow up · ${job.company}`,
    description: [
      `Send a follow-up about your application${job.recruiterName ? ` to ${job.recruiterName}` : ''}.`,
      ...describeJob(job),
      '',
      'Added from TrackFlow',
    ].join('\n'),
    location: '',
    allDay: true,
    startDate: date,
    endDate: nextDay(date),
  };
};

// Every event worth adding for a job: dated stages (soonest first), then a follow-up reminder.
export const getJobEvents = (job) => {
  const today = toTime(todayISO());
  const stages = job.hiringStages
    .map((stage, index) => ({ stage, index, event: buildStageEvent(job, stage, index) }))
    .filter(item => item.event)
    .map(item => ({ ...item, kind: 'stage', upcoming: toTime(item.stage.date) >= today }))
    .sort((a, b) => toTime(a.stage.date) - toTime(b.stage.date) || (a.stage.time || '').localeCompare(b.stage.time || ''));

  const items = [...stages];
  const isAwaiting = !['Offered', 'Rejected'].includes(job.status);
  if (isAwaiting) {
    const followUp = buildFollowUpEvent(job);
    if (followUp) items.push({ kind: 'followup', event: followUp, upcoming: true, due: needsFollowUp(job) });
  }
  return items;
};

// The next stage that is still to happen, used for the "Next" badge.
export const getNextStage = (job) => {
  const today = toTime(todayISO());
  return job.hiringStages
    .filter(stage => stage.date && toTime(stage.date) >= today && !['completed', 'failed'].includes(stage.status))
    .sort((a, b) => toTime(a.date) - toTime(b.date) || (a.time || '').localeCompare(b.time || ''))[0] || null;
};

// ---------- Targets ----------

export const googleCalendarUrl = (event) => {
  const dates = event.allDay
    ? `${compactDate(event.startDate)}/${compactDate(event.endDate)}`
    : `${toUtcStamp(event.start)}/${toUtcStamp(event.end)}`;
  const params = new URLSearchParams({ action: 'TEMPLATE', text: event.title, dates, details: event.description });
  if (event.location) params.set('location', event.location);
  return `https://calendar.google.com/calendar/render?${params}`;
};

export const outlookCalendarUrl = (event) => {
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: event.title,
    body: event.description,
    startdt: event.allDay ? event.startDate : event.start.toISOString(),
    enddt: event.allDay ? event.endDate : event.end.toISOString(),
  });
  if (event.allDay) params.set('allday', 'true');
  if (event.location) params.set('location', event.location);
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params}`;
};

const escapeIcs = (text) => String(text)
  .replace(/\\/g, '\\\\')
  .replace(/;/g, '\\;')
  .replace(/,/g, '\\,')
  .replace(/\r?\n/g, '\\n');

// Lines longer than 75 octets must be folded (RFC 5545 §3.1).
const foldLine = (line) => {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts = [];
  let current = '';
  let size = 0;
  for (const char of line) {
    const charSize = new TextEncoder().encode(char).length;
    if (size + charSize > (parts.length ? 74 : 75)) {
      parts.push(current);
      current = '';
      size = 0;
    }
    current += char;
    size += charSize;
  }
  parts.push(current);
  return parts.join('\r\n ');
};

export const buildIcs = (events) => {
  const stamp = toUtcStamp(new Date());
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TrackFlow//Job Tracker//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  events.forEach(event => {
    lines.push('BEGIN:VEVENT', `UID:${event.uid}`, `DTSTAMP:${stamp}`);
    if (event.allDay) {
      lines.push(`DTSTART;VALUE=DATE:${compactDate(event.startDate)}`, `DTEND;VALUE=DATE:${compactDate(event.endDate)}`);
    } else {
      lines.push(`DTSTART:${toUtcStamp(event.start)}`, `DTEND:${toUtcStamp(event.end)}`);
    }
    lines.push(`SUMMARY:${escapeIcs(event.title)}`, `DESCRIPTION:${escapeIcs(event.description)}`);
    if (event.location) lines.push(`LOCATION:${escapeIcs(event.location)}`);
    // Timed events get a reminder 30 minutes before; all-day ones at 9am that day.
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeIcs(event.title)}`,
      event.allDay ? 'TRIGGER:PT9H' : 'TRIGGER:-PT30M', 'END:VALARM');
    lines.push('END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
};

// Download (or, on iPhone, open in Calendar) an .ics file with the given events.
export const downloadIcs = (events, filename) => {
  const blob = new Blob([buildIcs(events)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const slugify = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event';

// Human-readable time for a stage: '10 Dec 2026, 14:30' or '10 Dec 2026'.
export const formatStageWhen = (stage) => {
  if (!stage.date) return '';
  const d = new Date(toTime(stage.date));
  const day = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return stage.time ? `${day}, ${stage.time}` : day;
};
