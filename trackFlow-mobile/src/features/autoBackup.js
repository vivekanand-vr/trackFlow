// Saves a copy by itself, whenever you leave the app after changing something. That covers
// everything without running in the background, since the data only ever changes in the app.
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { buildExportFile, jobsStore, markExported, todayISO } from '../utils/jobs';
import { pitchesStore, senderStore } from '../utils/profiles';
import { loadResumes, serializeResumes } from '../utils/resumes';
import { createStore } from '../utils/storage';
import { canAutoBackup, fingerprint, forgetPlace, writeBackup } from '../platform/autoBackup';

export const KEEP_BACKUPS = 7;

// null when off, else { kind: 'folder' | 'file', uri, name, savedAt, print, failed }
// print: a fingerprint of the data in the last copy, to tell whether anything has changed.
export const autoBackupStore = createStore('autoBackup', (raw) => {
  try {
    const saved = JSON.parse(raw || 'null');
    return saved?.uri ? saved : null;
  } catch {
    return null;
  }
});

const valueOf = (store) => store.getSnapshot().value;

const backUp = async () => {
  const place = valueOf(autoBackupStore);
  if (!place) return;
  // The place may be changed or turned off while a copy is being written.
  const update = (result) => autoBackupStore.set(prev => (prev?.uri === place.uri ? { ...prev, ...result } : prev));
  try {
    const data = { jobs: valueOf(jobsStore), sender: valueOf(senderStore), pitchProfiles: valueOf(pitchesStore) };
    // Never replace a good backup with an empty one.
    if (data.jobs.length === 0 && data.pitchProfiles.length === 0) return;
    const resumes = await loadResumes();
    const print = await fingerprint(JSON.stringify([data, resumes.map(({ pitchId, name, updatedAt }) => [pitchId, name, updatedAt])]));
    if (print === place.print && !place.failed) return;
    const file = buildExportFile({ ...data, resumes: await serializeResumes(resumes) });
    await writeBackup(place, { text: JSON.stringify(file, null, 2), date: todayISO(), keep: KEEP_BACKUPS });
    markExported();
    update({ savedAt: new Date().toISOString(), print, failed: false });
  } catch (err) {
    console.warn('Automatic backup failed', err);
    update({ failed: true });
  }
};

// One at a time. A call while one is running gets a fresh run after it.
let queue = Promise.resolve();
const runAutoBackup = () => { queue = queue.then(backUp); return queue; };

// Resolves to whether the first copy was saved.
export const turnOnAutoBackup = async (place) => {
  const previous = valueOf(autoBackupStore);
  autoBackupStore.set({ ...place, savedAt: null, print: null, failed: false });
  if (previous && previous.uri !== place.uri) await forgetPlace(previous);
  await runAutoBackup();
  return !valueOf(autoBackupStore)?.failed;
};

export const turnOffAutoBackup = async () => {
  const place = valueOf(autoBackupStore);
  autoBackupStore.set(null);
  if (place) await forgetPlace(place);
};

export const useAutoBackupRunner = () => {
  useEffect(() => {
    if (!canAutoBackup) return undefined;
    // Catches up if the app was closed before it could finish.
    runAutoBackup();
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'background') runAutoBackup(); });
    return () => subscription.remove();
  }, []);
};
