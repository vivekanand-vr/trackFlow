import { useRef, useState } from 'react';
import { FiDownload, FiUpload, FiX, FiHardDrive } from 'react-icons/fi';
import Button from "../design/Button";
import ConfirmModal from '../modals/ConfirmModal';
import { parseImportFile, mergeJobs, daysSince, relativeDays, BACKUP_REMINDER_DAYS } from '../../utils/jobs';
import { useProfiles } from '../../utils/profilesContext';

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

// Footer with backup status and Import / Export. Exports include applications, email
// profiles and resumes; imports accept full exports, older job-only exports and profiles-only files.
function ExportImportData({ jobs, setJobs, lastExportAt, onExport }) {
  const { pitches, importProfiles } = useProfiles();
  const fileInputRef = useRef(null);
  const [pendingImport, setPendingImport] = useState(null); // { jobs, profiles }
  const [message, setMessage] = useState(null); // { type: 'error' | 'success', text }

  const exportDays = daysSince(lastExportAt);
  const isStale = jobs.length > 0 && (exportDays === null || exportDays >= BACKUP_REMINDER_DAYS);
  const hasData = jobs.length > 0 || pitches.length > 0;

  const describe = ({ jobs: importedJobs, profiles }) => [
    importedJobs && plural(importedJobs.length, 'application'),
    profiles && profiles.pitchProfiles.length > 0 && plural(profiles.pitchProfiles.length, 'pitch profile'),
    profiles?.resumes?.length > 0 && plural(profiles.resumes.length, 'resume'),
    profiles?.sender && 'your details',
  ].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1');

  const applyImport = async (parsed, mode) => {
    setPendingImport(null);
    if (parsed.jobs) setJobs(prev => (mode === 'replace' ? parsed.jobs : mergeJobs(prev, parsed.jobs)));
    try {
      if (parsed.profiles) await importProfiles(parsed.profiles, mode);
    } catch {
      setMessage({ type: 'error', text: "Everything was imported except the resumes, which couldn't be saved in this browser." });
      return;
    }
    setMessage({ type: 'success', text: `Imported ${describe(parsed) || 'nothing new'}.` });
  };

  const importFile = (e) => {
    const file = e.target.files[0];
    // Reset so choosing the same file again still triggers onChange.
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = parseImportFile(event.target.result);
        const wouldOverwrite = (parsed.jobs && jobs.length > 0) || (parsed.profiles && pitches.length > 0);
        // Nothing to overwrite: merge, which also keeps any details you've already filled in.
        if (wouldOverwrite) setPendingImport(parsed);
        else applyImport(parsed, 'merge');
      } catch (err) {
        setMessage({ type: 'error', text: `Couldn't import ${file.name}: ${err.message}` });
      }
    };
    reader.onerror = () => setMessage({ type: 'error', text: `Couldn't read ${file.name}.` });
    reader.readAsText(file);
  };

  const existing = [
    pendingImport?.jobs && jobs.length > 0 && plural(jobs.length, 'application'),
    pendingImport?.profiles && pitches.length > 0 && plural(pitches.length, 'pitch profile'),
  ].filter(Boolean).join(' and ');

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
          {hasData && (
            <Button
              size="sm"
              variant={isStale ? 'primary' : 'secondary'}
              onClick={onExport}
              title="Download your applications, email profiles and resumes"
              className="flex-1 sm:flex-none"
            >
              <FiDownload className="h-4 w-4" /> Export
            </Button>
          )}
          <input ref={fileInputRef} type="file" onChange={importFile} className="hidden" accept=".json,application/json" />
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
          title={`Import ${describe(pendingImport)}?`}
          message={
            <div className="space-y-2">
              <p>You already have {existing}.</p>
              <p><strong className="text-zinc-900">Merge</strong> keeps them and updates any with the same ID. Your details are only filled in if they&apos;re empty.</p>
              <p><strong className="text-zinc-900">Replace</strong> deletes them and keeps only what&apos;s in the file.</p>
            </div>
          }
          actions={[
            { label: 'Replace', variant: 'danger', onClick: () => applyImport(pendingImport, 'replace') },
            { label: 'Merge', variant: 'primary', onClick: () => applyImport(pendingImport, 'merge') },
          ]}
          onCancel={() => setPendingImport(null)}
        />
      )}
    </footer>
  );
}

export default ExportImportData;
