import { useState, useEffect, lazy, Suspense } from 'react';
import { FiSearch, FiX, FiClock, FiList, FiColumns } from 'react-icons/fi';
import Button from './components/design/Button';
import JobForm from './components/JobForm';
import JobList from './components/JobList';
import JobBoard from './components/JobBoard';
import EmptyState from './components/EmptyState';
import SortJobs from "./components/actionButtons/SortJobs";
import DisplayType from './components/actionButtons/DisplayType';
import ExportImportData from './components/actionButtons/ExportImportData';
import NotificationModal from './components/modals/NotificationModal';
import EmailDrafterModal from './components/modals/EmailDrafterModal';
import ConfirmModal from './components/modals/ConfirmModal';
import { sortJobsByCtcAsc, sortJobsByCtcDes, sortJobsByDateAsc, sortJobsByDateDes } from './utils/Functions';
import {
  loadJobs, matchesQuery, needsFollowUp, exportJobs, getLastExportAt, daysSince, BACKUP_REMINDER_DAYS,
} from './utils/jobs';

// Recharts is large, so load the stats modal only when it's opened.
const Charts = lazy(() => import('./components/Charts'));

const VIEW_KEY = 'viewMode';

const HeroSection = () => {
  return (
    <div className='text-white'>
      <h1 className="text-4xl md:text-6xl font-bold mb-2 text-center">
          Track Flow
      </h1>
      <p className="text-lg md:text-2xl mb-6 text-center">
          Streamline your job search journey
      </p>
    </div>
  )
}

const ViewToggle = ({ view, setView }) => (
  <div className="inline-flex rounded-md border-2 border-black overflow-hidden bg-white" role="tablist" aria-label="View">
    {[
      { value: 'table', label: 'Table', icon: FiList },
      { value: 'board', label: 'Board', icon: FiColumns },
    ].map(({ value, label, icon: Icon }) => (
      <button
        key={value}
        type="button"
        role="tab"
        aria-selected={view === value}
        onClick={() => setView(value)}
        className={`flex items-center gap-1.5 px-3 py-2 font-semibold text-sm transition-colors ${
          view === value ? 'bg-[#640d14] text-white' : 'hover:bg-gray-100'
        }`}
      >
        <Icon /> {label}
      </button>
    ))}
  </div>
);

function Dashboard() {
  const [jobs, setJobs] = useState(loadJobs);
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
  const [displayType, setDisplayType] = useState('All');
  const [query, setQuery] = useState('');
  const [followUpOnly, setFollowUpOnly] = useState(false);
  const [view, setView] = useState(() => localStorage.getItem(VIEW_KEY) || 'table');
  // undefined = closed, null = blank draft, job object = draft prefilled from that job
  const [emailJob, setEmailJob] = useState(undefined);
  const [jobToDelete, setJobToDelete] = useState(null);

  useEffect(() => {
    localStorage.setItem('jobs', JSON.stringify(jobs));
  }, [jobs]);

  useEffect(() => {
    localStorage.setItem(VIEW_KEY, view);
  }, [view]);

  const handleSort = (type) => {
    switch (type) {
      case 'Most Recent':
        setJobs(sortJobsByDateDes(jobs));
        break;
      case 'Least Recent':
        setJobs(sortJobsByDateAsc(jobs));
        break;
      case 'CTC Highest First':
        setJobs(sortJobsByCtcDes(jobs));
        break;
      default:
        setJobs(sortJobsByCtcAsc(jobs));
        break;
    }
  };

  const stamp = (job) => ({ ...job, updatedAt: new Date().toISOString() });

  const addJob = (job) => {
    setJobs(prevJobs => [...prevJobs, stamp(job)]);
  };

  const updateJob = (updatedJob) => {
    setJobs(prevJobs => prevJobs.map(job => (job.id === updatedJob.id ? stamp(updatedJob) : job)));
  };

  const changeStatus = (job, status) => updateJob({ ...job, status });

  const markFollowedUp = (job, date) => updateJob({ ...job, followedUpAt: date });

  const confirmDelete = () => {
    setJobs(prevJobs => prevJobs.filter(job => job.id !== jobToDelete.id));
    setJobToDelete(null);
  };

  const handleAddClick = () => {
    setSelectedJob(null);
    setShowModal(true);
  };

  const handleUpdateClick = (job) => {
    setSelectedJob(job);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedJob(null);
  };

  const handleExportFromReminder = () => {
    setLastExportAt(exportJobs(jobs));
    setShowBackupReminder(false);
  };

  const clearFilters = () => {
    setQuery('');
    setDisplayType('All');
    setFollowUpOnly(false);
  };

  const followUpCount = jobs.filter(job => needsFollowUp(job)).length;
  const visibleJobs = jobs.filter(job =>
    (displayType === 'All' || job.status === displayType) &&
    (!followUpOnly || needsFollowUp(job)) &&
    matchesQuery(job, query)
  );
  const actions = { onDraftEmail: setEmailJob, onUpdate: handleUpdateClick, onDelete: setJobToDelete };

  const renderJobs = () => {
    if (jobs.length === 0) {
      return (
        <EmptyState
          message="No job applications found. Start adding your applications now!"
          actionLabel="Add Application"
          onAction={handleAddClick}
        />
      );
    }
    if (visibleJobs.length === 0) {
      return (
        <EmptyState
          message="No applications match your search and filters."
          actionLabel="Clear filters"
          onAction={clearFilters}
        />
      );
    }
    return view === 'board'
      ? <JobBoard jobs={visibleJobs} onStatusChange={changeStatus} {...actions} />
      : <JobList jobs={visibleJobs} {...actions} />;
  };

  return (
    <div className="p-4 md:p-6 md:mx-8">
      {showBackupReminder && (
        <NotificationModal
          daysSinceExport={daysSince(lastExportAt)}
          onExport={handleExportFromReminder}
          onClose={() => setShowBackupReminder(false)}
        />
      )}

      <HeroSection />

      {/* Actions */}
      <div className="flex flex-wrap gap-3 md:gap-4 mb-3 font-poppins">
        <Button onClick={handleAddClick}> Add Application </Button>
        <SortJobs onSort={handleSort} />
        <DisplayType displayType={displayType} setDisplayType={setDisplayType} />
        <Button disabled={jobs.length === 0} onClick={() => setShowStats(true)}>
          Show Stats
        </Button>
        <Button onClick={() => setEmailJob(null)}>
          Draft Email
        </Button>
      </div>

      {/* Search, follow-up filter and view */}
      {jobs.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 mb-4 font-poppins">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, position, skill, location…"
              aria-label="Search applications"
              className="w-full pl-9 pr-9 py-2 rounded-md border-2 border-black focus:outline-none focus:ring-2 focus:ring-white"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
                aria-label="Clear search"
              >
                <FiX />
              </button>
            )}
          </div>

          {(followUpCount > 0 || followUpOnly) && (
            <button
              type="button"
              onClick={() => setFollowUpOnly(f => !f)}
              aria-pressed={followUpOnly}
              title="Applications waiting on the company with no activity for 7+ days"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-md border-2 font-semibold text-sm transition-colors ${
                followUpOnly
                  ? 'bg-amber-400 border-amber-400 text-black'
                  : 'bg-amber-100 border-amber-300 text-amber-900 hover:bg-amber-200'
              }`}
            >
              <FiClock /> Needs follow-up ({followUpCount})
            </button>
          )}

          <div className="ml-auto">
            <ViewToggle view={view} setView={setView} />
          </div>
        </div>
      )}

      {showModal && (
        <JobForm
          onSubmit={selectedJob ? updateJob : addJob}
          selectedJobData={selectedJob}
          onClose={handleCloseModal}
        />
      )}

      {showStats && (
        <Suspense fallback={null}>
          <Charts data={jobs} onClose={() => setShowStats(false)} />
        </Suspense>
      )}

      {emailJob !== undefined && (
        <EmailDrafterModal
          job={emailJob}
          onClose={() => setEmailJob(undefined)}
          onMarkFollowedUp={markFollowedUp}
        />
      )}

      {jobToDelete && (
        <ConfirmModal
          title="Delete application?"
          message={
            <>
              <strong>{jobToDelete.position}</strong> at <strong>{jobToDelete.company}</strong> will be removed.
              This can&apos;t be undone unless you&apos;ve exported your data.
            </>
          }
          actions={[{ label: 'Delete', onClick: confirmDelete, variant: 'danger' }]}
          onCancel={() => setJobToDelete(null)}
        />
      )}

      {renderJobs()}

      <ExportImportData
        jobs={jobs}
        setJobs={setJobs}
        lastExportAt={lastExportAt}
        onExported={setLastExportAt}
      />
    </div>
  );
}

export default Dashboard;
