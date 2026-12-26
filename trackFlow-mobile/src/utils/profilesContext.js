import { createContext, useContext } from 'react';

export const ProfilesContext = createContext(null);

// { sender, setSender, pitches, saveFailed, upsertPitch, deletePitch, importProfiles,
//   getResume, uploadResume, deleteResume, copyResume, exportResumes }
export const useProfiles = () => {
  const value = useContext(ProfilesContext);
  if (!value) throw new Error('useProfiles must be used inside <ProfilesProvider>');
  return value;
};
