// Keeps Android's scheduled notifications in step with the applications.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { canNotify, getAccess, requestAccess, requestExactTiming, scheduleReminders } from '../platform/notifications';
import { jobsStore } from '../utils/jobs';
import { buildReminders } from '../utils/reminders';
import { createStore, readItem, useStore, writeItem } from '../utils/storage';

const ASKED_KEY = 'remindersAsked';

const settingsStore = createStore('reminders', (raw) => {
  try {
    return { stages: true, followUps: true, ...JSON.parse(raw || '{}') };
  } catch {
    return { stages: true, followUps: true };
  }
});

const RemindersContext = createContext(null);
export const useReminders = () => useContext(RemindersContext);

export const RemindersProvider = ({ children }) => {
  const { value: jobs } = useStore(jobsStore);
  const { value: settings } = useStore(settingsStore);
  const [access, setAccess] = useState(null); // what Android allows; null until known
  const firstJobs = useRef(jobs);

  const refresh = useCallback(async (request) => {
    try {
      setAccess(await request());
    } catch (err) {
      console.warn(err);
    }
  }, []);

  // Checked again on every return: it can be changed in Android's settings.
  useEffect(() => {
    if (!canNotify) return undefined;
    refresh(getAccess);
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') refresh(getAccess); });
    return () => subscription.remove();
  }, [refresh]);

  useEffect(() => {
    if (!access) return;
    const reminders = buildReminders(jobs, settings);
    if (access.allowed) {
      scheduleReminders(reminders, access.exact);
    } else if (reminders.length > 0 && jobs !== firstJobs.current && access.canAsk && !readItem(ASKED_KEY)) {
      // Android's question comes once, right after saving the first thing worth a reminder.
      writeItem(ASKED_KEY, '1');
      refresh(requestAccess);
    }
  }, [jobs, settings, access, refresh]);

  const isBlocked = Boolean(access) && !access.allowed && (settings.stages || settings.followUps);
  const value = useMemo(() => ({
    settings,
    access,
    isBlocked,
    isMissing: isBlocked && buildReminders(jobs, settings).length > 0, // there is one that can't arrive
    change: (changes) => settingsStore.set(prev => ({ ...prev, ...changes })),
    allow: () => refresh(requestAccess),
    allowExact: () => refresh(requestExactTiming),
  }), [jobs, settings, access, isBlocked, refresh]);
  return <RemindersContext.Provider value={value}>{children}</RemindersContext.Provider>;
};
