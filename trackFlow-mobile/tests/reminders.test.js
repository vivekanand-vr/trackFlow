import { describe, expect, it } from 'vitest';
import { createEmptyJob } from '../src/utils/jobs';
import { buildReminders } from '../src/utils/reminders';
import { findByLink, parseSharedJob } from '../src/utils/sharedJob';

const NOW = new Date(2026, 2, 20, 12).getTime();
const job = (fields = {}) => ({
  ...createEmptyJob(), id: 'a', company: 'Acme', position: 'Dev', status: 'Applied', date: '2026-03-18', hiringStages: [], ...fields,
});
const stage = (fields) => ({ type: 'interview', status: 'scheduled', date: '2026-03-25', ...fields });
const list = (jobs, settings) => buildReminders(jobs, settings, NOW).map(r => [new Date(r.at).toString().slice(0, 21), r.title, r.body, r.jobId]);
const onlyStages = { followUps: false };

describe('reminders', () => {
  it('come the evening before and an hour before a timed stage', () => {
    expect(list([job({ hiringStages: [stage({ time: '14:30' })] })], onlyStages)).toEqual([
      ['Tue Mar 24 2026 18:00', 'Interview tomorrow', 'Dev at Acme · 14:30', 'a'],
      ['Wed Mar 25 2026 13:30', 'Interview in 1 hour', 'Dev at Acme · 14:30', 'a'],
    ]);
  });

  it('come the evening before and that morning for a stage without a time', () => {
    expect(list([job({ hiringStages: [stage({ type: 'hr_round' })] })], onlyStages).map(r => r.slice(0, 2))).toEqual([
      ['Tue Mar 24 2026 18:00', 'HR Interview tomorrow'], ['Wed Mar 25 2026 09:00', 'HR Interview today'],
    ]);
  });

  it('leave out what is past, finished or no longer relevant', () => {
    expect(list([job({ hiringStages: [stage({ date: '2026-03-20', time: '13:30' })] })], onlyStages).map(r => r[1])).toEqual(['Interview in 1 hour']);
    expect(list([job({ hiringStages: [stage({ date: '2026-03-20', time: '12:30' })] })], onlyStages)).toEqual([]);
    expect(list([job({ hiringStages: [stage({ status: 'completed' }), stage({ status: 'failed' }), stage({ date: '' })] })], onlyStages)).toEqual([]);
    expect(list([job({ status: 'Rejected', hiringStages: [stage()] })])).toEqual([]);
  });

  it('come once a morning for follow-ups', () => {
    expect(list([job()])).toEqual([['Wed Mar 25 2026 10:00', 'Follow up with Acme', 'Dev · no news for 7 days', 'a']]);
    const many = ['A', 'B', 'C', 'D', 'E'].map(company => job({ id: company, company }));
    expect(list(many)).toEqual([['Wed Mar 25 2026 10:00', 'Follow up on 5 applications', 'A, B, C and 2 more', null]]);
    expect(list(many.slice(0, 3))[0][2]).toBe('A, B and C');
    expect(list([job({ status: 'Offered' })])).toEqual([]);
    expect(list([job()], { followUps: false })).toEqual([]);
  });

  it('wait until a follow-up is really due', () => {
    const progressAt = new Date(2026, 2, 18, 15).toISOString();
    expect(list([job({ progressAt })])[0][0]).toBe('Thu Mar 26 2026 10:00');
  });
});

describe('a shared job', () => {
  const link = 'https://www.linkedin.com/jobs/view/123?trk=x';
  it('is read from LinkedIn and browser wording', () => {
    expect(parseSharedJob({ text: `Check out this job at Razorpay: ${link}` })).toEqual({ status: 'Saved', jobLink: link, company: 'Razorpay' });
    expect(parseSharedJob({ subject: 'Razorpay hiring Frontend Engineer in Bengaluru, Karnataka, India | LinkedIn', text: link }))
      .toEqual({ status: 'Saved', jobLink: link, company: 'Razorpay', position: 'Frontend Engineer', location: 'Bengaluru' });
    expect(parseSharedJob({ subject: 'Backend Engineer at Zerodha', text: link })).toMatchObject({ position: 'Backend Engineer', company: 'Zerodha' });
  });

  it('keeps wording it cannot read as a note', () => {
    expect(parseSharedJob({ subject: 'Great role!', text: `Have a look (${link}).` })).toEqual({ status: 'Saved', jobLink: link, notes: 'Great role!\nHave a look' });
    expect(parseSharedJob({ text: `We're hiring Backend Engineers in Pune ${link}` })).toEqual({ status: 'Saved', jobLink: link, notes: "We're hiring Backend Engineers in Pune" });
    const long = `${'Very '.repeat(12)}Senior Engineer at Acme`;
    expect(parseSharedJob({ subject: long, text: link })).toEqual({ status: 'Saved', jobLink: link, notes: long });
  });

  it('is recognised when it is already tracked', () => {
    const jobs = [job({ jobLink: 'https://in.linkedin.com/jobs/view/9' }), job({ id: 'b', jobLink: link }), job({ id: 'c', jobLink: 'https://acme.com/jobs?id=4' })];
    expect(findByLink(jobs, 'https://linkedin.com/jobs/view/123/?utm_source=share&refId=q#top').id).toBe('b');
    expect(findByLink(jobs, 'https://www.acme.com/jobs?utm_medium=x&id=4').id).toBe('c');
    expect(findByLink(jobs, 'https://acme.com/jobs?id=5')).toBeUndefined();
    expect(findByLink([job()], '')).toBeUndefined();
  });

  it('needs something to go on', () => {
    expect(parseSharedJob({ text: '  ' })).toBeNull();
    expect(parseSharedJob({ text: 'Dev wanted' })).toEqual({ status: 'Saved', jobLink: '', notes: 'Dev wanted' });
  });
});
