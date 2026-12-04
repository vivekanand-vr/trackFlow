import { useRef, useState } from 'react';
import Button from "../design/Button";
import ConfirmModal from '../modals/ConfirmModal';
import { parseImportedJobs, mergeJobs, exportJobs, daysSince, relativeDays } from '../../utils/jobs';

function ExportImportData({ jobs, setJobs, lastExportAt, onExported }) {
  const fileInputRef = useRef(null);
  const [pendingImport, setPendingImport] = useState(null);
  const [message, setMessage] = useState(null); // { type: 'error' | 'success', text }

  const exportData = () => {
    onExported(exportJobs(jobs));
  };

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
    <div className="flex flex-col items-center my-4 pb-4 font-poppins gap-3">
      <div className="flex flex-wrap justify-center items-center gap-4">
        {jobs.length > 0 && (
          <Button onClick={exportData}>
            Export Data
          </Button>
        )}
        <Button onClick={() => fileInputRef.current?.click()}>
          Import Data
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          onChange={importData}
          className="hidden"
          accept=".json,application/json"
        />
      </div>

      {jobs.length > 0 && (
        <p className="text-sm text-white/80">
          Last exported: {lastExportAt ? relativeDays(daysSince(lastExportAt)) : 'never'}
        </p>
      )}

      {message && (
        <p
          role="status"
          className={`text-sm px-3 py-1.5 rounded-md ${
            message.type === 'error' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
          }`}
        >
          {message.text}
          <button type="button" onClick={() => setMessage(null)} className="ml-3 font-semibold" aria-label="Dismiss">×</button>
        </p>
      )}

      {pendingImport && (
        <ConfirmModal
          title={`Import ${pendingImport.length} application${pendingImport.length === 1 ? '' : 's'}?`}
          message={
            <>
              You already have {jobs.length} application{jobs.length === 1 ? '' : 's'}.
              <br /><strong>Merge</strong> keeps them and updates any with the same ID.
              <br /><strong>Replace</strong> deletes them and keeps only the imported file.
            </>
          }
          actions={[
            { label: 'Replace', variant: 'danger', onClick: () => applyImport(pendingImport, pendingImport.length) },
            { label: 'Merge', variant: 'primary', onClick: () => applyImport(mergeJobs(jobs, pendingImport), pendingImport.length) },
          ]}
          onCancel={() => setPendingImport(null)}
        />
      )}
    </div>
  );
}

export default ExportImportData;
