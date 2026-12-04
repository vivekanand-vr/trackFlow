import { useState } from 'react';
import JobCard from './JobCard';
import { JOB_STATUSES } from '../utils/jobs';

const COLUMN_ACCENTS = {
  '': 'border-gray-400',
  Applied: 'border-sky-400',
  Paused: 'border-gray-500',
  Interviewing: 'border-yellow-400',
  Scheduled: 'border-blue-500',
  Pending: 'border-orange-400',
  Offered: 'border-green-500',
  Rejected: 'border-red-500',
};

// Kanban view: one column per status. Drag a card to another column to change its status.
const JobBoard = ({ jobs, onStatusChange, onDraftEmail, onUpdate, onDelete }) => {
  const [dragOver, setDragOver] = useState(null);

  // Only show the "No status" column when some job actually has no status.
  const columns = jobs.some(job => !job.status) ? ['', ...JOB_STATUSES] : JOB_STATUSES;

  const handleDrop = (e, status) => {
    e.preventDefault();
    setDragOver(null);
    const id = e.dataTransfer.getData('text/plain');
    const job = jobs.find(j => j.id === id);
    if (job && job.status !== status) onStatusChange(job, status);
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {columns.map(status => {
        const columnJobs = jobs.filter(job => (job.status || '') === status);
        return (
          <section
            key={status || 'none'}
            onDragOver={(e) => { e.preventDefault(); setDragOver(status); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(null); }}
            onDrop={(e) => handleDrop(e, status)}
            className={`w-72 shrink-0 rounded-md p-3 flex flex-col gap-3 transition-colors border-t-4 ${COLUMN_ACCENTS[status]} ${
              dragOver === status ? 'bg-white/40' : 'bg-white/15'
            }`}
          >
            <h2 className="flex items-center justify-between text-white font-semibold font-poppins">
              {status || 'No status'}
              <span className="text-xs bg-white/20 rounded-full px-2 py-0.5">{columnJobs.length}</span>
            </h2>
            {columnJobs.map(job => (
              <JobCard
                key={job.id}
                job={job}
                showStatus={false}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', job.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDraftEmail={onDraftEmail}
                onUpdate={onUpdate}
                onDelete={onDelete}
              />
            ))}
            {columnJobs.length === 0 && (
              <p className="text-white/60 text-xs text-center py-4 border border-dashed border-white/30 rounded">
                Drop here
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
};

export default JobBoard;
