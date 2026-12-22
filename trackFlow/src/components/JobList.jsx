import { useState } from 'react';
import { FiSearch } from 'react-icons/fi';
import { HiringStagesCell } from './HiringStages';
import NotesModal from './modals/NotesModal';
import JobCard, { FollowUpBadge, JobActions, JobLink, SkillChips, NextStageBadge } from './JobCard';
import StatusBadge from './design/StatusBadge';
import EmptyState from './EmptyState';
import { formatDate } from '../utils/jobs';

const RecruiterCell = ({ name, contact }) => {
  if (!name && !contact) return <span className="text-zinc-300">—</span>;
  return (
    <div className="flex flex-col">
      {name && <span className="text-zinc-900">{name}</span>}
      {contact && (
        contact.includes('@')
          ? <a href={`mailto:${contact}`} className="break-all text-xs text-zinc-500 underline-offset-2 hover:text-zinc-900 hover:underline">{contact}</a>
          : <span className="text-xs text-zinc-500">{contact}</span>
      )}
    </div>
  );
};

const COLUMNS = ['Company', 'Status', 'CTC', 'Applied', 'Location', 'Stages', 'Skills', 'Recruiter', ''];

// Table on large screens, cards below. When filters match nothing, the table keeps its
// header and shows the message in place of rows.
const JobList = ({ jobs, noResults, ...actions }) => {
  const [notesJob, setNotesJob] = useState(null);
  const rowActions = { ...actions, onViewNotes: setNotesJob };

  return (
    <>
      {/* Phones and tablets: cards */}
      <div className="lg:hidden">
        {jobs.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white">{noResults}</div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {jobs.map(job => <JobCard key={job.id} job={job} {...rowActions} />)}
          </div>
        )}
      </div>

      {/* Desktop: table */}
      <div className="hidden overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm lg:block">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50/80">
              <tr>
                {COLUMNS.map((column, i) => (
                  <th key={i} scope="col" className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-zinc-500">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {jobs.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS.length}>{noResults}</td>
                </tr>
              )}
              {jobs.map((job) => (
                <tr key={job.id} className="align-top transition-colors hover:bg-zinc-50/70">
                  <td className="px-4 py-3">
                    <div className="font-medium text-zinc-900">{job.company}</div>
                    <div className="flex items-center gap-1 text-zinc-500">
                      {job.position} <JobLink href={job.jobLink} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col items-start gap-1.5">
                      <StatusBadge status={job.status} />
                      <FollowUpBadge job={job} />
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-zinc-900">{job.salary ? `₹${job.salary} LPA` : <span className="text-zinc-300">—</span>}</td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-zinc-600">{formatDate(job.date) || <span className="text-zinc-300">—</span>}</td>
                  <td className="px-4 py-3 text-zinc-600">{job.location || <span className="text-zinc-300">—</span>}</td>
                  <td className="px-2.5 py-2">
                    <div className="flex flex-col items-start gap-1">
                      <HiringStagesCell job={job} />
                      <div className="px-1.5"><NextStageBadge job={job} onClick={actions.onAddToCalendar} /></div>
                    </div>
                  </td>
                  <td className="max-w-[14rem] px-4 py-3"><SkillChips skills={job.keySkills} /></td>
                  <td className="px-4 py-3"><RecruiterCell name={job.recruiterName} contact={job.recruiterContact} /></td>
                  <td className="px-2 py-2"><div className="flex justify-end"><JobActions job={job} {...rowActions} /></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {notesJob && (
        <NotesModal title={`Note · ${notesJob.company}`} notes={notesJob.notes} onClose={() => setNotesJob(null)} />
      )}
    </>
  );
};

export const NoResults = ({ query, onClear }) => (
  <EmptyState
    icon={FiSearch}
    title="No matching applications"
    message={query ? `Nothing matches "${query}" with the current filters.` : 'Nothing matches the current filters.'}
    action={onClear && (
      <button type="button" onClick={onClear} className="text-sm font-medium text-zinc-900 underline underline-offset-4 hover:text-zinc-600">
        Clear search and filters
      </button>
    )}
  />
);

export default JobList;
