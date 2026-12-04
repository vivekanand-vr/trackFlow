import { useRef, useState } from 'react';
import { FiDownload, FiUpload, FiX, FiHardDrive } from 'react-icons/fi';
import Button from "../design/Button";
import ConfirmModal from '../modals/ConfirmModal';
import { parseImportedJobs, mergeJobs, exportJobs, daysSince, relativeDays, BACKUP_REMINDER_DAYS } from '../../utils/jobs';

function ExportImportData({ jobs, setJobs, lastExportAt, onExported }) {
  const fileInputRef = useRef(null);
  const [pendingImport, setPendingImport] = useState(null);
  const [message, setMessage] = useState(null); // { type: 'error' | 'success', text }

  const exportDays = daysSince(lastExportAt);
  const isStale = jobs.length > 0 && (exportDays === null || exportDays >= BACKUP_REMINDER_DAYS);

  const applyImport = (nextJobs, count) => {
    setJobs(nextJobs);
    setPendingImport(null);
    setMessage({ type: 'success', text: `Imported ${count} application${count === 1 ? '' : 's'}.` });
  };

  const importData = (e) => {
    const file = e.target.files[0];
    // Reset so choosing the same file again still triggers onChange.
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = parseImportedJobs(event.target.result);
        if (jobs.length === 0) {
          applyImport(imported, imported.length);
        } else {
          setPendingImport(imported);
        }
      } catch (err) {
        setMessage({ type: 'error', text: `Couldn't import ${file.name}: ${err.message}` });
      }
    };
    reader.onerror = () => setMessage({ type: 'error', text: `Couldn't read ${file.name}.` });
    reader.readAsText(file);
  };

  return (
    <footer className="mt-8 border-t border-zinc-200 pt-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-sm text-zinc-500">
          <FiHardDrive className="h-4 w-4 shrink-0" />
          <span>
            Stored in this browser only.
            {jobs.length > 0 && (
              <>
                {' '}Last export:{' '}
                <span className={isStale ? 'font-medium text-orange-600' : 'text-zinc-700'}>
                  {lastExportAt ? relativeDays(exportDays) : 'never'}
                </span>
              </>
            )}
          </span>
        </p>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => fileInputRef.current?.click()} className="flex-1 sm:flex-none">
            <FiUpload className="h-4 w-4" /> Import
          </Button>
          {jobs.length > 0 && (
            <Button size="sm" variant={isStale ? 'primary' : 'secondary'} onClick={() => onExported(exportJobs(jobs))} className="flex-1 sm:flex-none">
              <FiDownload className="h-4 w-4" /> Export
            </Button>
          )}
          <input ref={fileInputRef} type="file" onChange={importData} className="hidden" accept=".json,application/json" />
        </div>
      </div>

      {message && (
        <div
          role="status"
          className={`mt-3 flex items-start justify-between gap-3 rounded-lg px-3 py-2 text-sm ring-1 ring-inset ${
            message.type === 'error' ? 'bg-red-50 text-red-700 ring-red-600/20' : 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
          }`}
        >
          <span>{message.text}</span>
          <button type="button" onClick={() => setMessage(null)} aria-label="Dismiss" className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100">
            <FiX className="h-4 w-4" />
          </button>
        </div>
      )}

      {pendingImport && (
        <ConfirmModal
          title={`Import ${pendingImport.length} application${pendingImport.length === 1 ? '' : 's'}?`}
          message={
            <div className="space-y-2">
              <p>You already have {jobs.length} application{jobs.length === 1 ? '' : 's'}.</p>
              <p><strong className="text-zinc-900">Merge</strong> keeps them and updates any with the same ID.</p>
              <p><strong className="text-zinc-900">Replace</strong> deletes them and keeps only the imported file.</p>
            </div>
          }
          actions={[
            { label: 'Replace', variant: 'danger', onClick: () => applyImport(pendingImport, pendingImport.length) },
            { label: 'Merge', variant: 'primary', onClick: () => applyImport(mergeJobs(jobs, pendingImport), pendingImport.length) },
          ]}
          onCancel={() => setPendingImport(null)}
        />
      )}
    </footer>
  );
}

export default ExportImportData;
