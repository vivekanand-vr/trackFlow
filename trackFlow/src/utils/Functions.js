// Sort a copy of the jobs by a numeric value. Jobs without the value (no listed CTC, or a saved
// job with no applied date) always go last. direction: 1 = ascending, -1 = descending.
const sortBy = (jobs, valueOf, direction) =>
  jobs.slice().sort((a, b) => {
    const x = valueOf(a);
    const y = valueOf(b);
    if (Number.isNaN(x) || Number.isNaN(y)) return Number.isNaN(x) - Number.isNaN(y);
    return (x - y) * direction;
  });

const dateOf = (job) => Date.parse(job.date);
const ctcOf = (job) => parseFloat(job.salary);

export const sortJobsByDateDes = (jobs) => sortBy(jobs, dateOf, -1);
export const sortJobsByDateAsc = (jobs) => sortBy(jobs, dateOf, 1);
export const sortJobsByCtcDes = (jobs) => sortBy(jobs, ctcOf, -1);
export const sortJobsByCtcAsc = (jobs) => sortBy(jobs, ctcOf, 1);
