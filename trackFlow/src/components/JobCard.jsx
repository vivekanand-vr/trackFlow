import { FiEdit2, FiMail, FiExternalLink, FiClock, FiTrash2, FiFileText, FiCalendar, FiMove } from "react-icons/fi";
import { HiringStagesCell } from './HiringStages';
import StatusBadge from './design/StatusBadge';
import Button from './design/Button';
import { formatDate, getFollowUpDays, JOB_STATUSES } from '../utils/jobs';
import { getNextStage, STAGE_LABELS, formatStageWhen } from '../utils/calendar';

export const FollowUpBadge = ({ job }) => {
  const days = getFollowUpDays(job);
  if (days === null) return null;
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700 ring-1 ring-inset ring-orange-600/20"
      title={`No activity for ${days} days. Consider sending a follow-up email.`}
    >
      <FiClock className="h-3 w-3" /> Follow up · {days}d
    </span>
  );
};

// The next stage still to happen. Clicking it opens "Add to calendar".
export const NextStageBadge = ({ job, onClick }) => {
  const next = getNextStage(job);
  if (!next) return null;
  const when = formatStageWhen(next).replace(/ \d{4}/, '');
  const label = `${STAGE_LABELS[next.type] || 'Stage'} · ${when}`;
  return (
    <button
      type="button"
      onClick={() => onClick?.(job)}
      disabled={!onClick}
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700 ring-1 ring-inset ring-violet-600/20 enabled:hover:bg-violet-100"
      title={`Next: ${label}. Add it to your calendar`}
    >
      <FiCalendar className="h-3 w-3" /> {label}
    </button>
  );
};

export const JobLink = ({ href }) => {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex shrink-0 rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
      title="Open job posting"
      aria-label="Open job posting"
      onClick={(e) => e.stopPropagation()}
    >
      <FiExternalLink className="h-3.5 w-3.5" />
    </a>
  );
};

export const SkillChips = ({ skills }) => (
  <div className="flex flex-wrap gap-1">
    {skills.map(skill => (
      <span key={skill} className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-xs font-medium text-zinc-600">{skill}</span>
    ))}
  </div>
);

// "Move to" menu, for touch screens and keyboards where cards can't be dragged.
// A native select laid over an icon, so phones show their own picker.
const MoveMenu = ({ job, onMove }) => (
  <span className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 focus-within:ring-2 focus-within:ring-zinc-900 hover:bg-zinc-100 hover:text-zinc-900" title="Move to">
    <FiMove className="h-4 w-4" />
    <select
      value={job.status}
      onChange={(e) => onMove(job, e.target.value)}
      aria-label={`Move ${job.company} to`}
      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
    >
      {!job.status && <option value="">No status</option>}
      {JOB_STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
    </select>
  </span>
);

export const JobActions = ({ job, onMove, onDraftEmail, onUpdate, onDelete, onViewNotes, onAddToCalendar }) => (
  <div className="flex items-center">
    {onMove && <MoveMenu job={job} onMove={onMove} />}
    {onAddToCalendar && (
      <Button variant="ghost" size="icon" onClick={() => onAddToCalendar(job)} title="Add to calendar" aria-label="Add to calendar">
        <FiCalendar className="h-4 w-4" />
      </Button>
    )}
    {onViewNotes && job.notes && (
      <Button variant="ghost" size="icon" onClick={() => onViewNotes(job)} title="View note" aria-label="View note">
        <FiFileText className="h-4 w-4" />
      </Button>
    )}
    <Button variant="ghost" size="icon" onClick={() => onDraftEmail(job)} title={job.emailLog.length ? `Draft email (${job.emailLog.length} sent)` : 'Draft email'} aria-label="Draft email">
      <FiMail className="h-4 w-4" />
    </Button>
    <Button variant="ghost" size="icon" onClick={() => onUpdate(job)} title="Edit" aria-label="Edit">
      <FiEdit2 className="h-4 w-4" />
    </Button>
    <Button variant="ghost" size="icon" onClick={() => onDelete(job)} title="Delete" aria-label="Delete" className="hover:!bg-red-50 hover:!text-red-600">
      <FiTrash2 className="h-4 w-4" />
    </Button>
  </div>
);

// On the board (showStatus false) cards are narrow, so the calendar lives on the "Next" badge only.
const JobCard = ({ job, showStatus = true, draggable = false, onDragStart, onAddToCalendar, ...actions }) => (
  <article
    draggable={draggable}
    onDragStart={onDragStart}
    className={`group rounded-lg border border-zinc-200 bg-white p-3.5 shadow-sm transition-shadow hover:shadow-md ${
      draggable ? 'cursor-grab active:cursor-grabbing' : ''
    }`}
  >
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <h3 className="truncate text-sm font-semibold text-zinc-900">{job.company}</h3>
        <p className="flex items-center gap-1 text-sm text-zinc-600">
          <span className="truncate">{job.position}</span>
          <JobLink href={job.jobLink} />
        </p>
      </div>
      {showStatus && <StatusBadge status={job.status} />}
    </div>

    <p className="mt-2 flex flex-wrap gap-x-1.5 text-xs text-zinc-500">
      {[job.salary && `₹${job.salary} LPA`, job.location, formatDate(job.date)].filter(Boolean).map((part, i, parts) => (
        <span key={i} className="whitespace-nowrap">{part}{i < parts.length - 1 && <span className="ml-1.5 text-zinc-300">·</span>}</span>
      ))}
    </p>

    {(job.keySkills.length > 0 || getFollowUpDays(job) !== null || getNextStage(job)) && (
      <div className="mt-2.5 flex flex-wrap items-center gap-1">
        <NextStageBadge job={job} onClick={onAddToCalendar} />
        <FollowUpBadge job={job} />
        <SkillChips skills={job.keySkills} />
      </div>
    )}

    {(job.recruiterName || job.recruiterContact) && (
      <p className="mt-2.5 truncate text-xs text-zinc-500">
        {[job.recruiterName, job.recruiterContact].filter(Boolean).join(' · ')}
      </p>
    )}

    <div className="-mx-1.5 -mb-1.5 mt-3 flex items-center justify-between border-t border-zinc-100 pt-1.5">
      <HiringStagesCell job={job} compact={!showStatus} />
      <JobActions job={job} {...actions} onAddToCalendar={showStatus ? onAddToCalendar : undefined} />
    </div>
  </article>
);

export default JobCard;
