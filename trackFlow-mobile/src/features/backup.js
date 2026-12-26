// Exporting and importing everything. The files are the same as the TrackFlow web app's, so a
// backup made in either opens in the other.
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { buildExportFile, daysSince, getLastExportAt, jobsStore, markExported, todayISO, BACKUP_REMINDER_DAYS } from '../utils/jobs';
import { buildProfileFile, extractProfiles } from '../utils/profiles';
import { useProfiles } from '../utils/profilesContext';
import { pickFile } from '../platform/files';
import { useStore } from '../utils/storage';
import { useToast } from '../ui/Toast';
import { autoBackupStore } from './autoBackup';
import { useFiles } from './files';

const BackupContext = createContext(null);
export const useBackup = () => useContext(BackupContext);

const JSON_TYPE = 'application/json';

// Many Android file apps label .json files as plain text or "unknown", which would leave a
// backup greyed out, so any file can be picked and its contents are checked instead.
export const pickJson = () => pickFile({ types: '*/*', extensions: ['.json', JSON_TYPE] });

export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

// 'a', 'a and b', 'a, b and c'
export const joinList = (parts) => parts.filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1');

export const parseProfilesFile = (text) => {
  try {
    return extractProfiles(JSON.parse(text));
  } catch {
    return null;
  }
};

export const BackupProvider = ({ children }) => {
  const { value: jobs } = useStore(jobsStore);
  const { sender, pitches, exportResumes } = useProfiles();
  const { deliver } = useFiles();
  const toast = useToast();
  const { value: auto } = useStore(autoBackupStore);
  const [lastExportAt, setLastExportAt] = useState(getLastExportAt);

  // If resumes can't be read, still back up everything else, but say so.
  const readResumes = useCallback(async () => {
    try {
      return await exportResumes();
    } catch (err) {
      console.warn(err);
      toast("Your resumes couldn't be read, so this export won't include them.", { error: true });
      return undefined;
    }
  }, [exportResumes, toast]);

  // Resolves to whether the file was saved or shared; only then does it count as a backup.
  const exportAll = useCallback(async () => {
    const data = buildExportFile({ jobs, sender, pitchProfiles: pitches, resumes: await readResumes() });
    const done = await deliver(
      { name: `trackflow-${todayISO()}.json`, type: JSON_TYPE, text: JSON.stringify(data, null, 2) },
      { title: 'Export everything' }
    );
    if (done) setLastExportAt(markExported());
    return done;
  }, [jobs, sender, pitches, readResumes, deliver]);

  const exportProfiles = useCallback(async () => {
    const data = buildProfileFile(sender, pitches, await readResumes());
    return deliver(
      { name: `trackflow-profiles-${todayISO()}.json`, type: JSON_TYPE, text: JSON.stringify(data, null, 2) },
      { title: 'Export profiles' }
    );
  }, [sender, pitches, readResumes, deliver]);

  // Days since the last backup of either kind. While automatic backup works, there's nothing to
  // remind anyone of: its last copy is only old if nothing has changed since.
  const days = [lastExportAt, auto?.savedAt].map(daysSince).filter(d => d !== null);
  const exportDays = days.length > 0 ? Math.min(...days) : null;
  const isAutomatic = Boolean(auto?.savedAt) && !auto.failed;
  const isStale = jobs.length > 0 && !isAutomatic && (exportDays === null || exportDays >= BACKUP_REMINDER_DAYS);
  const needsAttention = isStale || Boolean(auto?.failed);
  const value = useMemo(
    () => ({ exportAll, exportProfiles, exportDays, isStale, needsAttention }),
    [exportAll, exportProfiles, exportDays, isStale, needsAttention]
  );
  return <BackupContext.Provider value={value}>{children}</BackupContext.Provider>;
};
