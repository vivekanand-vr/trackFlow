import { useRef, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { FiCopy, FiTrash2, FiPlus, FiUpload, FiDownload, FiLayers, FiX } from 'react-icons/fi';
import Modal from '../design/Modal';
import Button from '../design/Button';
import Select from '../design/Select';
import SegmentedControl from '../design/SegmentedControl';
import EmptyState from '../EmptyState';
import ConfirmModal from '../modals/ConfirmModal';
import SenderForm from './SenderForm';
import PitchEditor from './PitchEditor';
import { useProfiles } from '../../utils/profilesContext';
import { STARTER_OPTIONS, createPitch, buildProfileFile, extractProfiles, isSenderReady } from '../../utils/profiles';
import { downloadJson } from '../../utils/download';
import { todayISO } from '../../utils/jobs';

const StarterPicker = ({ onPick, onCancel }) => (
  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-3 py-2">
    <span className="text-sm text-zinc-600">Start from:</span>
    {STARTER_OPTIONS.map(({ value, label }) => (
      <Button key={value} size="xs" onClick={() => onPick(value)}>{label}</Button>
    ))}
    {onCancel && (
      <Button variant="ghost" size="xs" onClick={onCancel} className="ml-auto" aria-label="Cancel">
        <FiX className="h-3.5 w-3.5" />
      </Button>
    )}
  </div>
);

// Profile settings: your details (who the emails are from) and pitch profiles (how you
// present yourself for each kind of role).
const ProfileModal = ({ initialTab = 'details', initialPitchId, onClose }) => {
  const { sender, pitches, upsertPitch, deletePitch, importProfiles, getResume, copyResume, exportResumes } = useProfiles();
  const [tab, setTab] = useState(initialTab);
  const [selectedId, setSelectedId] = useState(initialPitchId || pitches[0]?.id || null);
  const [showStarters, setShowStarters] = useState(false);
  const [pitchToDelete, setPitchToDelete] = useState(null);
  const [pendingImport, setPendingImport] = useState(null);
  const [message, setMessage] = useState(null);
  const fileInputRef = useRef(null);

  const selected = pitches.find(p => p.id === selectedId) || pitches[0] || null;

  const addPitch = (starter) => {
    const pitch = createPitch(starter);
    upsertPitch(pitch);
    setSelectedId(pitch.id);
    setShowStarters(false);
  };

  const duplicatePitch = () => {
    const copy = { ...selected, id: uuidv4(), name: `${selected.name} (copy)`, highlights: [...selected.highlights], keywords: [...selected.keywords] };
    upsertPitch(copy);
    setSelectedId(copy.id);
    copyResume(selected.id, copy.id).catch(() => setMessage({ type: 'error', text: "The profile was duplicated, but its resume couldn't be copied." }));
  };

  const confirmDelete = () => {
    deletePitch(pitchToDelete.id).catch(() => setMessage({ type: 'error', text: "The profile was deleted, but its resume couldn't be removed from this browser." }));
    setSelectedId(pitches.find(p => p.id !== pitchToDelete.id)?.id || null);
    setPitchToDelete(null);
  };

  const applyImport = async (profiles, mode) => {
    setPendingImport(null);
    setSelectedId(profiles.pitchProfiles[0]?.id || selectedId);
    try {
      await importProfiles(profiles, mode);
    } catch {
      setMessage({ type: 'error', text: "Your profiles were imported, but the resumes couldn't be saved in this browser." });
      return;
    }
    const count = profiles.pitchProfiles.length;
    const resumeCount = profiles.resumes?.length || 0;
    const parts = [
      `${count} pitch profile${count === 1 ? '' : 's'}`,
      resumeCount > 0 && `${resumeCount} resume${resumeCount === 1 ? '' : 's'}`,
      profiles.sender && 'your details',
    ].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1');
    setMessage({ type: 'success', text: `Imported ${parts}.` });
  };

  const importFile = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      let profiles = null;
      try {
        profiles = extractProfiles(JSON.parse(event.target.result));
      } catch {
        // handled below
      }
      if (!profiles) {
        setMessage({ type: 'error', text: `${file.name} doesn't contain TrackFlow profiles.` });
        return;
      }
      // Nothing to overwrite: merge, which also keeps any details you've already filled in.
      if (pitches.length > 0) setPendingImport(profiles);
      else applyImport(profiles, 'merge');
    };
    reader.readAsText(file);
  };

  const exportProfiles = async () => {
    let resumes;
    try {
      resumes = await exportResumes();
    } catch {
      setMessage({ type: 'error', text: "Your resumes couldn't be read, so the export doesn't include them." });
    }
    downloadJson(buildProfileFile(sender, pitches, resumes), `trackflow-profiles-${todayISO()}.json`);
  };

  const tabs = [
    { value: 'details', label: 'Your details' },
    { value: 'pitches', label: `Pitch profiles${pitches.length ? ` (${pitches.length})` : ''}` },
  ];

  return (
    <Modal
      title="Email profile"
      description="Who your emails are from, and how you pitch yourself for each kind of role."
      size="2xl"
      onClose={onClose}
      footer={
        <>
          <div className="mr-auto flex gap-2">
            <Button size="sm" onClick={() => fileInputRef.current?.click()}>
              <FiUpload className="h-4 w-4" /> Import
            </Button>
            {(pitches.length > 0 || isSenderReady(sender)) && (
              <Button size="sm" onClick={exportProfiles}>
                <FiDownload className="h-4 w-4" /> Export
              </Button>
            )}
            <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={importFile} className="hidden" />
          </div>
          <Button variant="primary" onClick={onClose}>Done</Button>
        </>
      }
    >
      <div className="mb-5">
        <SegmentedControl label="Profile section" options={tabs} value={tab} onChange={setTab} />
      </div>

      {message && (
        <div
          role="status"
          className={`mb-4 flex items-start justify-between gap-3 rounded-lg px-3 py-2 text-sm ring-1 ring-inset ${
            message.type === 'error' ? 'bg-red-50 text-red-700 ring-red-600/20' : 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
          }`}
        >
          <span>{message.text}</span>
          <button type="button" onClick={() => setMessage(null)} aria-label="Dismiss" className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100">
            <FiX className="h-4 w-4" />
          </button>
        </div>
      )}

      {tab === 'details' ? (
        <SenderForm />
      ) : pitches.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300">
          <EmptyState
            icon={FiLayers}
            title="No pitch profiles yet"
            message="A pitch profile is how you present yourself for one kind of role: an introduction, your best highlights and a one-line summary. Create one per role you apply for, or import a profiles file."
            action={<StarterPicker onPick={addPitch} />}
            className="py-10"
          />
        </div>
      ) : (
        <div className="space-y-5">
          {/* Toolbar: pick a profile, add, duplicate, delete */}
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={selected?.id || ''}
              onChange={(e) => setSelectedId(e.target.value)}
              aria-label="Pitch profile"
              className="w-full sm:w-72"
            >
              {pitches.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
            <Button onClick={() => setShowStarters(s => !s)} aria-expanded={showStarters}>
              <FiPlus className="h-4 w-4" /> New
            </Button>
            <Button onClick={duplicatePitch} disabled={!selected}>
              <FiCopy className="h-4 w-4" /> Duplicate
            </Button>
            <Button variant="ghost" onClick={() => setPitchToDelete(selected)} disabled={!selected} className="hover:!bg-red-50 hover:!text-red-600">
              <FiTrash2 className="h-4 w-4" /> Delete
            </Button>
          </div>
          {showStarters && <StarterPicker onPick={addPitch} onCancel={() => setShowStarters(false)} />}

          {selected && <PitchEditor key={selected.id} pitch={selected} />}
        </div>
      )}

      {pitchToDelete && (
        <ConfirmModal
          title="Delete pitch profile?"
          message={<><strong className="font-medium text-zinc-900">{pitchToDelete.name}</strong>{getResume(pitchToDelete.id) && ' and its resume'} will be removed. This can&apos;t be undone unless you&apos;ve exported it.</>}
          actions={[{ label: 'Delete', variant: 'danger', onClick: confirmDelete }]}
          onCancel={() => setPitchToDelete(null)}
        />
      )}

      {pendingImport && (
        <ConfirmModal
          title={`Import ${pendingImport.pitchProfiles.length} pitch profile${pendingImport.pitchProfiles.length === 1 ? '' : 's'}?`}
          message={
            <div className="space-y-2">
              <p>You already have {pitches.length} pitch profile{pitches.length === 1 ? '' : 's'}.</p>
              <p><strong className="text-zinc-900">Merge</strong> keeps them and updates any with the same ID. Your details are only filled in if they&apos;re empty.</p>
              <p><strong className="text-zinc-900">Replace</strong> deletes them and uses only what&apos;s in the file.</p>
            </div>
          }
          actions={[
            { label: 'Replace', variant: 'danger', onClick: () => applyImport(pendingImport, 'replace') },
            { label: 'Merge', variant: 'primary', onClick: () => applyImport(pendingImport, 'merge') },
          ]}
          onCancel={() => setPendingImport(null)}
        />
      )}
    </Modal>
  );
};

export default ProfileModal;
