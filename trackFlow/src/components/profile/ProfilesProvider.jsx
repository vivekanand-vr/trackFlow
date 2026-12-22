import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ProfilesContext } from '../../utils/profilesContext';
import { senderStore, pitchesStore, mergePitches } from '../../utils/profiles';
import { useStore } from '../../utils/storage';
import { loadResumes, changeResumes, createResume, serializeResumes, requestPersistentStorage } from '../../utils/resumes';

const setSender = senderStore.set;
const setPitches = pitchesStore.set;

// Holds the sender details and pitch profiles (kept in localStorage) and each profile's
// resume (kept in IndexedDB).
const ProfilesProvider = ({ children }) => {
  const { value: sender, saveFailed: senderFailed } = useStore(senderStore);
  const { value: pitches, saveFailed: pitchesFailed } = useStore(pitchesStore);
  const saveFailed = senderFailed || pitchesFailed;
  const [resumes, setResumes] = useState([]);

  const refreshResumes = useCallback(async () => setResumes(await loadResumes()), []);
  const channelRef = useRef(null);
  useEffect(() => {
    const load = () => refreshResumes().catch(err => console.error("Couldn't load resumes", err));
    load();
    // Other open tabs say when they change a resume, so an old one is never sent.
    const channel = new BroadcastChannel('trackflow-resumes');
    channel.onmessage = load;
    channelRef.current = channel;
    return () => channel.close();
  }, [refreshResumes]);

  const saveResumes = useCallback(async (changes) => {
    await changeResumes(changes);
    channelRef.current?.postMessage('changed');
    await refreshResumes();
  }, [refreshResumes]);

  const upsertPitch = useCallback((pitch) => {
    setPitches(prev => (prev.some(p => p.id === pitch.id)
      ? prev.map(p => (p.id === pitch.id ? pitch : p))
      : [...prev, pitch]));
  }, []);

  const deletePitch = useCallback((id) => {
    setPitches(prev => prev.filter(p => p.id !== id));
    return saveResumes({ remove: [id] });
  }, [saveResumes]);

  const getResume = useCallback((pitchId) => resumes.find(r => r.pitchId === pitchId) || null, [resumes]);

  const uploadResume = useCallback(async (pitchId, file) => {
    const resume = await createResume(pitchId, file);
    await saveResumes({ put: [resume] });
    requestPersistentStorage();
  }, [saveResumes]);

  const deleteResume = useCallback((pitchId) => saveResumes({ remove: [pitchId] }), [saveResumes]);

  const copyResume = useCallback(async (fromId, toId) => {
    const resume = getResume(fromId);
    if (resume) await saveResumes({ put: [{ ...resume, pitchId: toId }] });
  }, [getResume, saveResumes]);

  // Read from storage rather than state, so an export can't miss resumes that are still loading.
  const exportResumes = useCallback(async () => serializeResumes(await loadResumes()), []);

  // mode 'merge': keep existing profiles, update matching ids, and only fill in your details if they're empty.
  // mode 'replace': take the file's profiles and details as they are.
  // Resolves once the file's resumes are saved.
  const importProfiles = useCallback(({ sender: importedSender, pitchProfiles, resumes: importedResumes }, mode = 'merge') => {
    if (mode === 'replace') {
      // Files from before resumes existed say nothing about them, so profiles that stay keep theirs.
      const kept = importedResumes ? [] : pitchProfiles.map(p => p.id);
      const remove = pitchesStore.getSnapshot().value.map(p => p.id).filter(id => !kept.includes(id));
      if (importedSender) setSender(importedSender);
      setPitches(pitchProfiles);
      return saveResumes({ remove, put: importedResumes || [] });
    }
    if (importedSender) setSender(prev => (prev.name.trim() ? prev : importedSender));
    setPitches(prev => mergePitches(prev, pitchProfiles));
    return saveResumes({ put: importedResumes || [] });
  }, [saveResumes]);

  const value = useMemo(
    () => ({
      sender, setSender, pitches, saveFailed, upsertPitch, deletePitch, importProfiles,
      getResume, uploadResume, deleteResume, copyResume, exportResumes,
    }),
    [sender, pitches, saveFailed, upsertPitch, deletePitch, importProfiles, getResume, uploadResume, deleteResume, copyResume, exportResumes]
  );

  return <ProfilesContext.Provider value={value}>{children}</ProfilesContext.Provider>;
};

export default ProfilesProvider;
