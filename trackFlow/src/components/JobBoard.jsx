import { useState } from 'react';
import JobCard from './JobCard';
import { JOB_STATUSES, STATUS_STYLES } from '../utils/jobs';

// Kanban view: one column per status. Drag a card to another column, or use its
// "Move to" menu, to change its status.
// Columns always render, so a search with no matches simply leaves every column empty.
const JobBoard = ({ jobs, onStatusChange, ...actions }) => {
  const [dragOver, setDragOver] = useState(null);

  // Only show the "No status" column when some job actually has no status.
  const columns = jobs.some(job => !job.status) ? ['', ...JOB_STATUSES] : JOB_STATUSES;

  const handleDrop = (e, status) => {
    e.preventDefault();
    setDragOver(null);
    const job = jobs.find(j => j.id === e.dataTransfer.getData('text/plain'));
    if (job && job.status !== status) onStatusChange(job, status);
  };

  return (
    <div className="scrollbar-thin -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
      {columns.map(status => {
        const columnJobs = jobs.filter(job => (job.status || '') === status);
        const isOver = dragOver === status;
        return (
          <section
            key={status || 'none'}
            onDragOver={(e) => { e.preventDefault(); setDragOver(status); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(null); }}
            onDrop={(e) => handleDrop(e, status)}
            aria-label={`${status || 'No status'} column`}
            className={`flex w-[82vw] shrink-0 snap-start flex-col rounded-xl p-2 transition-colors sm:w-72 xl:w-auto xl:min-w-[14.5rem] xl:flex-1 ${
              isOver ? 'bg-zinc-200/80 ring-2 ring-zinc-900/10' : 'bg-zinc-100'
            }`}
          >
            <header className="flex items-center gap-2 px-1.5 pb-2 pt-1">
              <span className={`h-2 w-2 rounded-full ${STATUS_STYLES[status].dot}`} />
              <h2 className="flex-1 text-sm font-semibold text-zinc-900">{status || 'No status'}</h2>
              <span className="rounded-md bg-white px-1.5 text-xs font-medium tabular-nums text-zinc-500 ring-1 ring-zinc-200">
                {columnJobs.length}
              </span>
            </header>
            <div className="flex flex-1 flex-col gap-2">
              {columnJobs.map(job => (
                <JobCard
                  key={job.id}
                  job={job}
                  showStatus={false}
                  draggable
                  onMove={onStatusChange}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', job.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  {...actions}
                />
              ))}
              {columnJobs.length === 0 && (
                <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-zinc-300 text-xs text-zinc-400">
                  {isOver ? 'Drop to move here' : 'No applications'}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
};

export default JobBoard;
