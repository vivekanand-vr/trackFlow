import { useCallback, useEffect, useMemo, useState } from 'react';
import { ProfilesContext } from '../../utils/profilesContext';
import { loadSender, loadPitches, saveSender, savePitches, mergePitches } from '../../utils/profiles';
import { loadResumes, changeResumes, createResume, serializeResumes, requestPersistentStorage } from '../../utils/resumes';

// Holds the sender details and pitch profiles (kept in localStorage) and each profile's
// resume (kept in IndexedDB).
const ProfilesProvider = ({ children }) => {
  const [sender, setSender] = useState(loadSender);
  const [pitches, setPitches] = useState(loadPitches);
  const [resumes, setResumes] = useState([]);

  useEffect(() => saveSender(sender), [sender]);
  useEffect(() => savePitches(pitches), [pitches]);

  const refreshResumes = useCallback(async () => setResumes(await loadResumes()), []);
  useEffect(() => {
    refreshResumes().catch(err => console.error("Couldn't load resumes", err));
  }, [refreshResumes]);

  const saveResumes = useCallback(async (changes) => {
    await changeResumes(changes);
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
      if (importedSender) setSender(importedSender);
      setPitches(pitchProfiles);
      // Files from before resumes existed say nothing about them, so profiles that stay keep theirs.
      const kept = importedResumes ? [] : pitchProfiles.map(p => p.id);
      const remove = pitches.map(p => p.id).filter(id => !kept.includes(id));
      return saveResumes({ remove, put: importedResumes || [] });
    }
    if (importedSender) setSender(prev => (prev.name.trim() ? prev : importedSender));
    setPitches(prev => mergePitches(prev, pitchProfiles));
    return saveResumes({ put: importedResumes || [] });
  }, [pitches, saveResumes]);

  const value = useMemo(
    () => ({
      sender, setSender, pitches, upsertPitch, deletePitch, importProfiles,
      getResume, uploadResume, deleteResume, copyResume, exportResumes,
    }),
    [sender, pitches, upsertPitch, deletePitch, importProfiles, getResume, uploadResume, deleteResume, copyResume, exportResumes]
  );

  return <ProfilesContext.Provider value={value}>{children}</ProfilesContext.Provider>;
};

export default ProfilesProvider;
