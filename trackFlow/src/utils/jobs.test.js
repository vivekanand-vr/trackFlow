import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  JOB_STATUSES, STATUS_STYLES, applyChanges, buildExportFile, createEmailLogEntry, createEmptyJob, getChanges,
  getFollowUpDays, mergeJobs, needsFollowUp, normalizeJob, parseImportFile,
} from './jobs';
import { createPitch, normalizeSender } from './profiles';
import { getJobEvents } from './calendar';
import { sortJobsByCtcAsc, sortJobsByCtcDes, sortJobsByDateAsc, sortJobsByDateDes } from './Functions';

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

it('every status has a style', () => {
  JOB_STATUSES.forEach(status => expect(STATUS_STYLES[status]).toBeDefined());
});

it('sorts jobs with no CTC or date last, in both directions', () => {
  const jobs = [job({ id: 'none', salary: '', date: '' }), job({ id: 'low', salary: '5', date: '2026-01-01' }), job({ id: 'high', salary: '90', date: '2026-02-01' })];
  const ids = list => list.map(j => j.id);
  expect(ids(sortJobsByCtcAsc(jobs))).toEqual(['low', 'high', 'none']);
  expect(ids(sortJobsByCtcDes(jobs))).toEqual(['high', 'low', 'none']);
  expect(ids(sortJobsByDateAsc(jobs))).toEqual(['low', 'high', 'none']);
  expect(ids(sortJobsByDateDes(jobs))).toEqual(['high', 'low', 'none']);
});
