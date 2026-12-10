import { useCallback, useEffect, useMemo, useState } from 'react';
import { ProfilesContext } from '../../utils/profilesContext';
import { loadSender, loadPitches, saveSender, savePitches, mergePitches } from '../../utils/profiles';

// Holds the sender details and pitch profiles, and keeps them in localStorage.
const ProfilesProvider = ({ children }) => {
  const [sender, setSender] = useState(loadSender);
  const [pitches, setPitches] = useState(loadPitches);

  useEffect(() => saveSender(sender), [sender]);
  useEffect(() => savePitches(pitches), [pitches]);

  const upsertPitch = useCallback((pitch) => {
    setPitches(prev => (prev.some(p => p.id === pitch.id)
      ? prev.map(p => (p.id === pitch.id ? pitch : p))
      : [...prev, pitch]));
  }, []);

  const deletePitch = useCallback((id) => {
    setPitches(prev => prev.filter(p => p.id !== id));
  }, []);

  // mode 'merge': keep existing profiles, update matching ids, and only fill in your details if they're empty.
  // mode 'replace': take the file's profiles and details as they are.
  const importProfiles = useCallback(({ sender: importedSender, pitchProfiles }, mode = 'merge') => {
    if (mode === 'replace') {
      if (importedSender) setSender(importedSender);
      setPitches(pitchProfiles);
      return;
    }
    if (importedSender) setSender(prev => (prev.name.trim() ? prev : importedSender));
    setPitches(prev => mergePitches(prev, pitchProfiles));
  }, []);

  const value = useMemo(
    () => ({ sender, setSender, pitches, upsertPitch, deletePitch, importProfiles }),
    [sender, pitches, upsertPitch, deletePitch, importProfiles]
  );

  return <ProfilesContext.Provider value={value}>{children}</ProfilesContext.Provider>;
};

export default ProfilesProvider;
