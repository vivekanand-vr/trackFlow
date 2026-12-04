import { FiEdit, FiMail, FiExternalLink, FiClock } from "react-icons/fi";
import { RiDeleteBin6Line } from "react-icons/ri";
import { HiringStagesCell } from './HiringStages';
import { formatDate, getFollowUpDays } from '../utils/jobs';

export const FollowUpBadge = ({ job }) => {
  const days = getFollowUpDays(job);
  if (days === null) return null;
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold whitespace-nowrap"
      title={`No activity for ${days} days. Consider sending a follow-up email.`}
    >
      <FiClock /> Follow up · {days}d
    </span>
  );
};

export const JobLink = ({ href }) => {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex text-blue-600 hover:text-blue-800 align-middle"
      title="Open job posting"
      onClick={(e) => e.stopPropagation()}
    >
      <FiExternalLink />
    </a>
  );
};

export const JobActions = ({ job, onDraftEmail, onUpdate, onDelete }) => (
  <div className="flex items-center gap-4">
    <button onClick={() => onDraftEmail(job)} className="text-gray-800" title="Draft email" aria-label="Draft email"><FiMail /></button>
    <button onClick={() => onUpdate(job)} className="text-blue-600" title="Edit" aria-label="Edit"><FiEdit /></button>
    <button onClick={() => onDelete(job)} className="text-red-600" title="Delete" aria-label="Delete"><RiDeleteBin6Line /></button>
  </div>
);

const JobCard = ({ job, showStatus = true, draggable = false, onDragStart, onDraftEmail, onUpdate, onDelete }) => (
  <article
    draggable={draggable}
    onDragStart={onDragStart}
    className={`bg-white rounded-md shadow p-3 space-y-2 text-sm ${draggable ? 'cursor-grab active:cursor-grabbing' : ''}`}
  >
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <h3 className="font-semibold text-base text-gray-900 break-words">{job.company}</h3>
        <p className="text-gray-700 break-words">
          {job.position} <JobLink href={job.jobLink} />
        </p>
      </div>
      {showStatus && job.status && (
        <span className="shrink-0 px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-xs font-semibold">{job.status}</span>
      )}
    </div>

    <p className="text-gray-600">
      {[job.salary && `${job.salary} LPA`, job.location, formatDate(job.date)].filter(Boolean).join(' · ')}
    </p>

    {job.keySkills.length > 0 && (
      <div className="flex flex-wrap gap-1.5">
        {job.keySkills.map(skill => (
          <span key={skill} className="px-2 py-0.5 bg-rose-200 rounded text-xs">{skill}</span>
        ))}
      </div>
    )}

    {(job.recruiterName || job.recruiterContact) && (
      <p className="text-gray-600 break-all">
        {[job.recruiterName, job.recruiterContact].filter(Boolean).join(' · ')}
      </p>
    )}

    <FollowUpBadge job={job} />

    <div className="flex items-center justify-between pt-1 border-t">
      <HiringStagesCell stages={job.hiringStages} />
      <JobActions job={job} onDraftEmail={onDraftEmail} onUpdate={onUpdate} onDelete={onDelete} />
    </div>
  </article>
);

export default JobCard;
