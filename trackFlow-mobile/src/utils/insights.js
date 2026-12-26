// The numbers behind the Insights charts.

const CTC_RANGES = [
  { name: '0–8', max: 8 },
  { name: '9–20', max: 20 },
  { name: '21–30', max: 30 },
  { name: '31+', max: Infinity },
];

export const statusBreakdown = (jobs, statuses) => ['', ...statuses]
  .map(status => ({ status, name: status || 'No status', value: jobs.filter(job => (job.status || '') === status).length }))
  .filter(entry => entry.value > 0);

export const ctcBreakdown = (jobs) => {
  const ranges = CTC_RANGES.map(({ name }) => ({ name, value: 0 }));
  let unlisted = 0;
  jobs.forEach(job => {
    const salary = parseFloat(job.salary);
    if (Number.isNaN(salary)) unlisted += 1;
    else ranges[CTC_RANGES.findIndex(range => salary <= range.max)].value += 1;
  });
  return { ranges, unlisted };
};
