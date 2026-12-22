import { useState, useEffect, lazy, Suspense } from 'react';
import {
  FiSearch, FiX, FiClock, FiList, FiColumns, FiPlus, FiMail, FiBarChart2, FiBriefcase, FiFilter, FiArrowDown, FiUser,
} from 'react-icons/fi';
import Button from './components/design/Button';
import Dropdown from './components/design/Dropdown';
import SegmentedControl from './components/design/SegmentedControl';
import JobForm from './components/JobForm';
import JobList, { NoResults } from './components/JobList';
import JobBoard from './components/JobBoard';
import EmptyState from './components/EmptyState';
import ExportImportData from './components/actionButtons/ExportImportData';
import NotificationModal from './components/modals/NotificationModal';
import EmailDrafterModal from './components/modals/EmailDrafterModal';
import CalendarModal from './components/modals/CalendarModal';
import ProfileModal from './components/profile/ProfileModal';
import SaveFailedBanner from './components/SaveFailedBanner';
import { useProfiles } from './utils/profilesContext';
import { useStore, readItem, writeItem } from './utils/storage';
import ConfirmModal from './components/modals/ConfirmModal';
import { sortJobsByCtcAsc, sortJobsByCtcDes, sortJobsByDateAsc, sortJobsByDateDes } from './utils/Functions';
import {
  jobsStore, getChanges, applyChanges, isAwaiting, matchesQuery, needsFollowUp, exportData, getLastExportAt, daysSince,
  BACKUP_REMINDER_DAYS, JOB_STATUSES, STATUS_STYLES,
} from './utils/jobs';

// Recharts is large, so load the insights modal only when it's opened.
const Charts = lazy(() => import('./components/Charts'));

const setJobs = jobsStore.set;

const VIEW_KEY = 'viewMode';
const SORT_KEY = 'sortBy';

const SORTERS = {
  newest: { label: 'Newest', sort: sortJobsByDateDes },
  oldest: { label: 'Oldest', sort: sortJobsByDateAsc },
  ctcHigh: { label: 'CTC: high to low', sort: sortJobsByCtcDes },
  ctcLow: { label: 'CTC: low to high', sort: sortJobsByCtcAsc },
};
const SORT_OPTIONS = Object.entries(SORTERS).map(([value, { label }]) => ({ value, label }));

const STATUS_OPTIONS = [
  { value: 'All', label: 'All' },
  ...JOB_STATUSES.map(status => ({ value: status, label: status, dot: STATUS_STYLES[status].dot })),
];

const VIEW_OPTIONS = [
  { value: 'table', label: 'Table', icon: FiList },
  { value: 'board', label: 'Board', icon: FiColumns },
];

const SummaryTile = ({ label, shortLabel, value, accent = 'text-zinc-900', className = '' }) => (
  <div className={`min-w-0 px-2 py-3 text-center sm:px-5 sm:py-4 sm:text-left ${className}`}>
    <p className="truncate text-[11px] font-medium text-zinc-500 sm:text-xs">
      <span className="sm:hidden">{shortLabel || label}</span>
      <span className="hidden sm:inline">{label}</span>
    </p>
    <p className={`mt-0.5 text-lg font-semibold tabular-nums tracking-tight sm:mt-1 sm:text-2xl ${accent}`}>{value}</p>
  </div>
);

function Dashboard() {
  const { value: jobs, saveFailed: jobsFailed } = useStore(jobsStore);
  const [lastExportAt, setLastExportAt] = useState(getLastExportAt);
  // Remind about backups on load if there's data that hasn't been exported recently.
  const [showBackupReminder, setShowBackupReminder] = useState(() => {
    if (jobs.length === 0) return false;
    const days = daysSince(lastExportAt);
    return days === null || days >= BACKUP_REMINDER_DAYS;
  });
  const [selectedJob, setSelectedJob] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState(() => (SORTERS[readItem(SORT_KEY)] ? readItem(SORT_KEY) : 'newest'));
  const [query, setQuery] = useState('');
  const [followUpOnly, setFollowUpOnly] = useState(false);
  const [view, setView] = useState(() => readItem(VIEW_KEY) || 'table');
  // undefined = closed, null = blank draft, job object = draft prefilled from that job
  const [emailJob, setEmailJob] = useState(undefined);
  const [jobToDelete, setJobToDelete] = useState(null);
  const [calendarJob, setCalendarJob] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const { sender, pitches, saveFailed: profilesFailed, exportResumes } = useProfiles();
  const saveFailed = jobsFailed || profilesFailed;

  useEffect(() => { writeItem(VIEW_KEY, view); }, [view]);
  useEffect(() => { writeItem(SORT_KEY, sortBy); }, [sortBy]);

  const addJob = (job) => setJobs(prev => [...prev, { ...job, updatedAt: new Date().toISOString() }]);
  // getUpdate receives the latest saved job, which may be newer than the one on screen.
  const updateJob = (id, getUpdate) => setJobs(prev => prev.map(job => (job.id === id ? applyChanges(job, getUpdate(job)) : job)));
  const saveForm = (edited) => {
    const changes = getChanges(selectedJob, edited);
    setJobs(prev => (prev.some(job => job.id === edited.id)
      ? prev.map(job => (job.id === edited.id ? applyChanges(job, changes) : job))
      // Deleted in another tab while the form was open: saving brings it back.
      : [...prev, applyChanges(selectedJob, changes)]));
  };
  const changeStatus = (job, status) => updateJob(job.id, () => ({ status }));
  const logEmail = (id, entry) => updateJob(id, job => ({ emailLog: [...job.emailLog, entry] }));
  const unlogEmail = (id, entryId) => updateJob(id, job => ({ emailLog: job.emailLog.filter(entry => entry.id !== entryId) }));
  // Popups keep the job they were opened with; show them its current version.
  const current = (job) => jobs.find(j => j.id === job?.id) || job;

  const confirmDelete = () => {
    setJobs(prev => prev.filter(job => job.id !== jobToDelete.id));
    setJobToDelete(null);
  };

  const openForm = (job = null) => {
    setSelectedJob(job);
    setShowModal(true);
  };

  const closeForm = () => {
    setShowModal(false);
    setSelectedJob(null);
  };

  const handleExport = async () => {
    // If resumes can't be read, still back up everything else, but say so.
    let resumes;
    try {
      resumes = await exportResumes();
    } catch {
      alert("Your resumes couldn't be read, so this export won't include them.");
    }
    setLastExportAt(exportData({ jobs, sender, pitchProfiles: pitches, resumes }));
    setShowBackupReminder(false);
  };

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('All');
    setFollowUpOnly(false);
  };

  const followUpCount = jobs.filter(job => needsFollowUp(job)).length;
  const hasFilters = query.trim() !== '' || statusFilter !== 'All' || followUpOnly;
  const visibleJobs = SORTERS[sortBy].sort(
    jobs.filter(job =>
      (statusFilter === 'All' || job.status === statusFilter) &&
      (!followUpOnly || needsFollowUp(job)) &&
      matchesQuery(job, query)
    )
  );
  const actions = { onDraftEmail: setEmailJob, onUpdate: openForm, onDelete: setJobToDelete, onAddToCalendar: setCalendarJob };

  const summary = {
    // Saved jobs aren't applications yet.
    total: jobs.filter(job => job.status !== 'Saved').length,
    active: jobs.filter(isAwaiting).length,
    interviews: jobs.filter(job => ['Scheduled', 'Interviewing'].includes(job.status)).length,
    offers: jobs.filter(job => job.status === 'Offered').length,
  };

  return (
    <div className={`min-h-screen ${saveFailed ? 'pt-14' : ''}`}>
      {saveFailed && <SaveFailedBanner onExport={handleExport} />}
      {/* Header */}
      <header className={`sticky z-40 border-b border-zinc-200 bg-white/85 backdrop-blur supports-[backdrop-filter]:bg-white/70 ${saveFailed ? 'top-14' : 'top-0'}`}>
        <div className="mx-auto flex h-14 max-w-screen-2xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-white">
              <FiBriefcase className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight">TrackFlow</p>
              <p className="hidden text-xs text-zinc-500 sm:block">Streamline your job search</p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button onClick={() => setShowProfile(true)} aria-label="Email profile" title="Email profile: your details and pitch profiles">
              <FiUser className="h-4 w-4" />
              <span className="hidden md:inline">Profile</span>
            </Button>
            <Button onClick={() => setEmailJob(null)} aria-label="Draft email">
              <FiMail className="h-4 w-4" />
              <span className="hidden sm:inline">Draft email</span>
            </Button>
            <Button variant="primary" onClick={() => openForm()}>
              <FiPlus className="h-4 w-4" />
              <span className="hidden sm:inline">Add application</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-screen-2xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
        {jobs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white">
            <EmptyState
              icon={FiBriefcase}
              title="No applications yet"
              message="Add the roles you've applied for to track stages, follow-ups and recruiter emails in one place."
              action={
                <Button variant="primary" onClick={() => openForm()}>
                  <FiPlus className="h-4 w-4" /> Add your first application
                </Button>
              }
              className="py-20 sm:py-28"
            />
          </div>
        ) : (
          <>
            {/* Summary */}
            <section
              aria-label="Summary"
              className="mb-5 grid grid-cols-4 divide-x divide-zinc-200 rounded-xl border border-zinc-200 bg-white shadow-sm sm:mb-6 sm:grid-cols-5"
            >
              <SummaryTile label="Applications" shortLabel="Total" value={summary.total} />
              <SummaryTile label="Active" value={summary.active} className="hidden sm:block" />
              <SummaryTile label="Interviews" value={summary.interviews} accent="text-amber-600" />
              <SummaryTile label="Offers" value={summary.offers} accent="text-emerald-600" />
              <SummaryTile label="Follow-ups due" shortLabel="Follow-ups" value={followUpCount} accent={followUpCount ? 'text-orange-600' : 'text-zinc-900'} />
            </section>

            {/* Toolbar: search sits inline with the filters */}
            <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-72">
                  <FiSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search company, role, skill…"
                    aria-label="Search applications"
                    className="h-9 w-full rounded-lg border border-zinc-300 bg-white pl-9 pr-9 text-sm shadow-sm placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 [&::-webkit-search-cancel-button]:hidden"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                      aria-label="Clear search"
                    >
                      <FiX className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <Dropdown label="Status" icon={FiFilter} value={statusFilter} options={STATUS_OPTIONS} onChange={setStatusFilter} />
                <Dropdown label="Sort" icon={FiArrowDown} value={sortBy} options={SORT_OPTIONS} onChange={setSortBy} />
                {(followUpCount > 0 || followUpOnly) && (
                  <button
                    type="button"
                    onClick={() => setFollowUpOnly(f => !f)}
                    aria-pressed={followUpOnly}
                    title="Waiting on the company with no progress for 7+ days"
                    className={`inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg border px-3 text-sm font-medium shadow-sm transition-colors
                      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 ${
                      followUpOnly ? 'border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-700' : 'border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    <FiClock className="h-4 w-4 opacity-70" />
                    <span className="hidden sm:inline">Follow-ups</span>
                    <span className={`rounded-full px-1.5 text-xs tabular-nums ${followUpOnly ? 'bg-white/20' : 'bg-orange-100 text-orange-700'}`}>
                      {followUpCount}
                    </span>
                  </button>
                )}
                {hasFilters && (
                  <Button variant="ghost" onClick={clearFilters}>
                    <FiX className="h-4 w-4" /> Clear
                  </Button>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 lg:justify-end">
                <Button onClick={() => setShowStats(true)} aria-label="Insights">
                  <FiBarChart2 className="h-4 w-4" /> <span className="hidden sm:inline">Insights</span>
                </Button>
                <SegmentedControl label="View" options={VIEW_OPTIONS} value={view} onChange={setView} />
              </div>
            </div>

            {hasFilters && (
              <p className="mb-3 text-sm text-zinc-500" aria-live="polite">
                {visibleJobs.length === 0 ? 'No applications match' : `Showing ${visibleJobs.length} of ${jobs.length}`}
                {query.trim() && (
                  <>
                    {visibleJobs.length === 0 ? ' ' : ' for '}
                    <span className="font-medium text-zinc-900">&ldquo;{query.trim()}&rdquo;</span>
                  </>
                )}
              </p>
            )}

            {view === 'board' ? (
              <JobBoard jobs={visibleJobs} onStatusChange={changeStatus} {...actions} />
            ) : (
              <JobList
                jobs={visibleJobs}
                noResults={<NoResults query={query.trim()} onClear={clearFilters} />}
                {...actions}
              />
            )}
          </>
        )}

        <ExportImportData jobs={jobs} setJobs={setJobs} lastExportAt={lastExportAt} onExport={handleExport} />
      </main>

      {showBackupReminder && (
        <NotificationModal
          daysSinceExport={daysSince(lastExportAt)}
          onExport={handleExport}
          onClose={() => setShowBackupReminder(false)}
        />
      )}

      {showModal && (
        <JobForm onSubmit={selectedJob ? saveForm : addJob} selectedJobData={selectedJob} onClose={closeForm} />
      )}

      {showStats && (
        <Suspense fallback={null}>
          <Charts data={jobs} onClose={() => setShowStats(false)} />
        </Suspense>
      )}

      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}

      {calendarJob && (
        <CalendarModal job={current(calendarJob)} onClose={() => setCalendarJob(null)} onEdit={openForm} />
      )}

      {emailJob !== undefined && (
        <EmailDrafterModal job={current(emailJob)} onClose={() => setEmailJob(undefined)} onLogEmail={logEmail} onUnlogEmail={unlogEmail} />
      )}

      {jobToDelete && (
        <ConfirmModal
          title="Delete application?"
          message={
            <>
              <strong className="font-medium text-zinc-900">{jobToDelete.position}</strong> at{' '}
              <strong className="font-medium text-zinc-900">{jobToDelete.company}</strong> will be removed.
              This can&apos;t be undone unless you&apos;ve exported your data.
            </>
          }
          actions={[{ label: 'Delete', onClick: confirmDelete, variant: 'danger' }]}
          onCancel={() => setJobToDelete(null)}
        />
      )}
    </div>
  );
}

export default Dashboard;
