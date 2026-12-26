// Every change to the saved applications.
import { applyChanges, getChanges, jobsStore, mergeJobs } from '../../utils/jobs';

const setJobs = jobsStore.set;

// getUpdate receives the latest saved job, which may be newer than the one on screen.
const updateJob = (id, getUpdate) =>
  setJobs(prev => prev.map(job => (job.id === id ? applyChanges(job, getUpdate(job)) : job)));

export const addJob = (job) => setJobs(prev => [...prev, { ...job, updatedAt: new Date().toISOString() }]);

// original: the job as it was when the form opened.
export const saveJob = (original, edited) => {
  const changes = getChanges(original, edited);
  setJobs(prev => (prev.some(job => job.id === edited.id)
    ? prev.map(job => (job.id === edited.id ? applyChanges(job, changes) : job))
    // Deleted in another tab while the form was open: saving brings it back.
    : [...prev, applyChanges(original, changes)]));
};

export const deleteJob = (id) => setJobs(prev => prev.filter(job => job.id !== id));
export const changeStatus = (job, status) => { if (job.status !== status) updateJob(job.id, () => ({ status })); };
export const logEmail = (id, entry) => updateJob(id, job => ({ emailLog: [...job.emailLog, entry] }));
export const unlogEmail = (id, entryId) =>
  updateJob(id, job => ({ emailLog: job.emailLog.filter(entry => entry.id !== entryId) }));
export const importJobs = (jobs, mode) => setJobs(prev => (mode === 'replace' ? jobs : mergeJobs(prev, jobs)));
