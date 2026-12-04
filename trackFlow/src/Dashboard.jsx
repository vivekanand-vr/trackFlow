import { useState, useEffect, lazy, Suspense } from 'react';
import Button from './components/design/Button';
import JobForm from './components/JobForm';
import JobList from './components/JobList';
import SortJobs from "./components/actionButtons/SortJobs";
import DisplayType from './components/actionButtons/DisplayType';
import ExportImportData from './components/actionButtons/ExportImportData';
import NotificationModal from './components/modals/NotificationModal';
import EmailDrafterModal from './components/modals/EmailDrafterModal';
import ConfirmModal from './components/modals/ConfirmModal';
import { sortJobsByCtcAsc, sortJobsByCtcDes, sortJobsByDateAsc, sortJobsByDateDes } from './utils/Functions';
import { loadJobs } from './utils/jobs';

// Recharts is large, so load the stats modal only when it's opened.
const Charts = lazy(() => import('./components/Charts'));

const HeroSection = () => {
  return (
    <div className='text-white'>
      <h1 className="text-6xl font-bold mb-2 text-center">
          Track Flow
      </h1>
      <p className="text-2xl mb-6 text-center">
          Streamline your job search journey
      </p>
    </div>
  )
}

function Dashboard() {
  const [jobs, setJobs] = useState(loadJobs);
  const [popup, setPopup] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [displayType, setDisplayType] = useState('All');
  // undefined = closed, null = blank draft, job object = draft prefilled from that job
  const [emailJob, setEmailJob] = useState(undefined);
  const [jobToDelete, setJobToDelete] = useState(null);

  useEffect(() => {
    localStorage.setItem('jobs', JSON.stringify(jobs));
  }, [jobs]);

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

  const addJob = (job) => {
    setJobs(prevJobs => [...prevJobs, job]);
  };

  const confirmDelete = () => {
    setJobs(prevJobs => prevJobs.filter(job => job.id !== jobToDelete.id));
    setJobToDelete(null);
  };

  const updateJob = (updatedJob) => {
    setJobs(prevJobs => prevJobs.map(job => (job.id === updatedJob.id ? updatedJob : job)));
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

  const filteredJobs = displayType === 'All' ? jobs : jobs.filter(job => job.status === displayType);

  return (
    <div className="p-6 mx-8">
      {popup && <NotificationModal onClose={() => setPopup(false)} />}

      <HeroSection />

      {/* All Buttons */}
      <div className="flex flex-wrap gap-4 mb-4 font-poppins">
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
        <EmailDrafterModal job={emailJob} onClose={() => setEmailJob(undefined)} />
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

      <JobList
        jobs={filteredJobs}
        filter={displayType}
        onAdd={handleAddClick}
        onDelete={setJobToDelete}
        onUpdate={handleUpdateClick}
        onDraftEmail={setEmailJob}
      />
      <ExportImportData jobs={jobs} setJobs={setJobs} />
    </div>
  );
}

export default Dashboard;
