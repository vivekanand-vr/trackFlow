import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  JOB_STATUSES, applyChanges, buildExportFile, createEmailLogEntry, createEmptyJob, getChanges,
  getFollowUpDays, mergeJobs, needsFollowUp, normalizeJob, parseImportFile,
} from '../src/utils/jobs';
import { createPitch, normalizeSender } from '../src/utils/profiles';
import { ctcBreakdown, statusBreakdown } from '../src/utils/insights';
import { buildIcs, getJobEvents, googleCalendarUrl, outlookCalendarUrl } from '../src/utils/calendar';
import { gmailUrl, mailtoUrl } from '../src/utils/mailLinks';
import webAppExport from './web-app-export.json';
import { sortJobsByCtcAsc, sortJobsByCtcDes, sortJobsByDateAsc, sortJobsByDateDes } from '../src/utils/sort';

const job = (fields = {}) => ({
  ...createEmptyJob(), id: 'a', company: 'Acme', position: 'Dev', status: 'Applied', date: '2026-03-01', hiringStages: [], ...fields,
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 2, 20, 12));
});
afterEach(() => vi.useRealTimers());

describe('import and export', () => {
  it('reads back everything it exports', () => {
    const data = {
      jobs: [job({ salary: '', emailLog: [createEmailLogEntry({ recipient: 'recruiter', type: 'application', to: 'a@b.c', pitchName: 'Backend', resumeName: 'cv.pdf' })] })],
      sender: normalizeSender({ name: 'Alex' }),
      pitchProfiles: [createPitch('backend')],
      resumes: [],
    };
    const parsed = parseImportFile(JSON.stringify(buildExportFile(data)));
    expect(parsed.jobs).toEqual(data.jobs);
    expect(parsed.profiles).toEqual({ sender: data.sender, pitchProfiles: data.pitchProfiles, resumes: [] });
  });

  it('reads a file exported by the web app and writes the same one back', () => {
    const { jobs, profiles } = parseImportFile(JSON.stringify(webAppExport));
    expect(profiles.resumes.map(r => r.name)).toEqual(webAppExport.resumes.map(r => r.name));
    const { sender, pitchProfiles } = profiles;
    expect(buildExportFile({ jobs, sender, pitchProfiles, resumes: webAppExport.resumes })).toEqual(webAppExport);
  });

  it('accepts an old export: a plain list with a combined recruiter field and the Paused status', () => {
    const { jobs, profiles } = parseImportFile(JSON.stringify([
      { id: 'x', company: 'Acme', position: 'Dev', status: 'Paused', recruiterContact: 'Priya priya@acme.com' },
    ]));
    expect(profiles).toBeNull();
    expect(jobs[0]).toMatchObject({ status: 'Pending', recruiterName: 'Priya', recruiterContact: 'priya@acme.com', emailLog: [], hiringStages: [] });
  });

  it('reports unusable files', () => {
    expect(() => parseImportFile('{')).toThrow("isn't valid JSON");
    expect(() => parseImportFile('{}')).toThrow('Expected a TrackFlow export');
    expect(() => parseImportFile('[{"company":"Acme"}]')).toThrow('Entry 1 is missing');
  });

  it('merges by id, keeping other jobs', () => {
    const merged = mergeJobs([job(), job({ id: 'b' })], [job({ company: 'New' })]);
    expect(merged.map(j => [j.id, j.company])).toEqual([['b', 'Acme'], ['a', 'New']]);
  });
});

describe('follow-ups', () => {
  it('are due 7 days after the last progress', () => {
    expect(getFollowUpDays(job())).toBe(19);
    expect(needsFollowUp(job({ date: '2026-03-14' }))).toBe(false);
    expect(needsFollowUp(job({ hiringStages: [{ type: 'interview', status: 'scheduled', date: '2026-03-25' }] }))).toBe(false);
  });

  it('are not reset by editing a note', () => {
    expect(needsFollowUp(applyChanges(job(), { notes: 'typo fixed' }))).toBe(true);
  });

  it('are reset by a new status, a changed stage or a sent email', () => {
    expect(needsFollowUp(applyChanges(job(), { status: 'Interviewing' }))).toBe(false);
    expect(needsFollowUp(applyChanges(job(), { hiringStages: [{ type: 'interview', status: 'completed', date: '2026-03-02' }] }))).toBe(false);
    expect(needsFollowUp(applyChanges(job(), { emailLog: [createEmailLogEntry({})] }))).toBe(false);
  });

  it('never apply to saved, withdrawn or decided jobs', () => {
    ['Saved', 'Withdrawn', 'Offered', 'Rejected'].forEach(status => {
      expect(needsFollowUp(job({ status }))).toBe(false);
      expect(getJobEvents(job({ status }))).toEqual([]);
    });
  });
});

describe('changes', () => {
  it('keeps only edited fields, so a form does not undo changes made elsewhere', () => {
    const opened = job();
    const changes = getChanges(opened, { ...opened, notes: 'hi' });
    expect(changes).toEqual({ notes: 'hi' });
    expect(applyChanges({ ...opened, status: 'Offered' }, changes)).toMatchObject({ status: 'Offered', notes: 'hi' });
  });

  it('dates a saved job when it moves to applied, but not when withdrawn', () => {
    const saved = job({ status: 'Saved', date: '' });
    expect(applyChanges(saved, { status: 'Applied' }).date).toBe('2026-03-20');
    expect(applyChanges(saved, { status: 'Withdrawn' }).date).toBe('');
    expect(applyChanges({ ...saved, date: '2026-01-01' }, { status: 'Applied' }).date).toBe('2026-01-01');
  });

  it('drops a damaged email log', () => {
    expect(normalizeJob({ company: 'A', position: 'B', emailLog: 'oops' }).emailLog).toEqual([]);
    expect(normalizeJob({ company: 'A', position: 'B', emailLog: [null, { id: '1' }] }).emailLog).toEqual([{ id: '1' }]);
  });
});

it('counts applications by status and CTC range', () => {
  const jobs = [job({ status: '', salary: '8' }), job({ salary: '8.5' }), job({ salary: '45' }), job({ salary: '' })];
  expect(statusBreakdown(jobs, JOB_STATUSES).map(s => [s.name, s.value])).toEqual([['No status', 1], ['Applied', 3]]);
  expect(ctcBreakdown(jobs)).toEqual({
    ranges: [{ name: '0–8', value: 1 }, { name: '9–20', value: 1 }, { name: '21–30', value: 0 }, { name: '31+', value: 1 }], unlisted: 1,
  });
});

describe('links', () => {
  const [{ event }] = getJobEvents(job({
    company: 'A&B', location: 'Remote', hiringStages: [{ type: 'interview', status: 'scheduled', date: '2026-03-25', time: '14:30' }],
  }));

  it('to calendars carry the event', () => {
    const google = new URL(googleCalendarUrl(event)).searchParams;
    expect(google.get('text')).toBe('Interview · A&B');
    expect(google.get('dates')).toMatch(/^2026032\dT\d{6}Z\/2026032\dT\d{6}Z$/);
    const outlook = new URL(outlookCalendarUrl(event)).searchParams;
    expect(outlook.get('subject')).toBe('Interview · A&B');
    expect(new Date(outlook.get('startdt'))).toEqual(new Date(2026, 2, 25, 14, 30));
    expect(buildIcs([event])).toContain('SUMMARY:Interview · A&B\r\n');
  });

  it('to mail apps keep line breaks and symbols', () => {
    const email = { to: 'a@b.c', subject: 'R&D | 50%', body: 'Hi,\n\n• one + two' };
    expect(new URL(gmailUrl(email)).searchParams.get('body')).toBe(email.body);
    expect(new URL(mailtoUrl(email)).searchParams.get('subject')).toBe(email.subject);
  });
});

it('sorts jobs with no CTC or date last, in both directions', () => {
  const jobs = [job({ id: 'none', salary: '', date: '' }), job({ id: 'low', salary: '5', date: '2026-01-01' }), job({ id: 'high', salary: '90', date: '2026-02-01' })];
  const ids = list => list.map(j => j.id);
  expect(ids(sortJobsByCtcAsc(jobs))).toEqual(['low', 'high', 'none']);
  expect(ids(sortJobsByCtcDes(jobs))).toEqual(['high', 'low', 'none']);
  expect(ids(sortJobsByDateAsc(jobs))).toEqual(['low', 'high', 'none']);
  expect(ids(sortJobsByDateDes(jobs))).toEqual(['high', 'low', 'none']);
});
