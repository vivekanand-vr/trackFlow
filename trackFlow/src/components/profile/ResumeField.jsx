import { useRef, useState } from 'react';
import { FiFileText, FiUpload, FiDownload, FiTrash2 } from 'react-icons/fi';
import Button from '../design/Button';
import ConfirmModal from '../modals/ConfirmModal';
import { useProfiles } from '../../utils/profilesContext';
import { RESUME_ACCEPT, MAX_RESUME_BYTES, formatBytes } from '../../utils/resumes';
import { downloadBlob } from '../../utils/download';

// Upload, replace, download or remove the resume of one pitch profile.
const ResumeField = ({ pitch, hint }) => {
  const { getResume, uploadResume, deleteResume } = useProfiles();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmRemove, setConfirmRemove] = useState(false);
  const inputRef = useRef(null);
  const resume = getResume(pitch.id);

  const run = async (action) => {
    setIsBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err?.message || "Couldn't save the change. Your browser may be blocking storage or out of space.");
    } finally {
      setIsBusy(false);
    }
  };

  const onFile = (e) => {
    const file = e.target.files[0];
    // Reset so choosing the same file again still triggers onChange.
    e.target.value = '';
    if (file) run(() => uploadResume(pitch.id, file));
  };

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-zinc-700">Resume</span>
      <div className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${resume ? 'border-zinc-200' : 'border-dashed border-zinc-300 bg-zinc-50'}`}>
        <FiFileText className="h-4 w-4 shrink-0 text-zinc-400" />
        <div className="min-w-0 flex-1 text-sm">
          {resume ? (
            <>
              <p className="truncate font-medium text-zinc-900" title={resume.name}>{resume.name}</p>
              <p className="text-xs text-zinc-500">{formatBytes(resume.size)}</p>
            </>
          ) : (
            <p className="text-zinc-500">PDF or Word, up to {formatBytes(MAX_RESUME_BYTES)}</p>
          )}
        </div>
        {resume && (
          <Button variant="ghost" size="icon" onClick={() => downloadBlob(resume.blob, resume.name)} title="Download resume" aria-label="Download resume">
            <FiDownload className="h-4 w-4" />
          </Button>
        )}
        <Button size="sm" onClick={() => inputRef.current?.click()} disabled={isBusy}>
          <FiUpload className="h-4 w-4" /> {resume ? 'Replace' : 'Upload'}
        </Button>
        {resume && (
          <Button variant="ghost" size="icon" onClick={() => setConfirmRemove(true)} disabled={isBusy} title="Remove resume" aria-label="Remove resume" className="hover:!text-red-600">
            <FiTrash2 className="h-4 w-4" />
          </Button>
        )}
        <input ref={inputRef} type="file" accept={RESUME_ACCEPT} onChange={onFile} aria-label="Resume file" className="hidden" />
      </div>
      {error
        ? <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>
        : hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}

      {confirmRemove && (
        <ConfirmModal
          title="Remove resume?"
          message={<><strong className="font-medium text-zinc-900">{resume?.name}</strong> will be removed from the {pitch.name} profile.</>}
          actions={[{ label: 'Remove', variant: 'danger', onClick: () => { setConfirmRemove(false); run(() => deleteResume(pitch.id)); } }]}
          onCancel={() => setConfirmRemove(false)}
        />
      )}
    </div>
  );
};

export default ResumeField;
