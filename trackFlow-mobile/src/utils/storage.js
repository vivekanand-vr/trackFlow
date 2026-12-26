import { useSyncExternalStore } from 'react';
import { getItem, setItem } from '../platform/kv';

// Storage can throw on any access: when it's full, or (in a browser) blocked by privacy settings.
export const readItem = (key) => {
  try {
    return getItem(key);
  } catch {
    return null;
  }
};

// Returns whether the value was saved.
export const writeItem = (key, value) => {
  try {
    setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

// Several browser tabs can share the same storage; on Android there is only ever one.
const hasTabs = () => typeof window !== 'undefined' && typeof document !== 'undefined' && typeof window.addEventListener === 'function';

// A saved value, shared between open tabs on the web.
// Every change is applied to the latest saved value, so tabs don't overwrite each other.
// parse: turns the stored text (or null) into the value.
export const createStore = (key, parse) => {
  let raw;
  let snapshot = null; // { value, saveFailed }
  const listeners = new Set();
  const notify = () => listeners.forEach(listener => listener());

  // Pick up changes made in another tab. After a failed save this tab holds the only copy
  // of its changes, so keep them instead.
  const refresh = () => {
    if (snapshot?.saveFailed) return false;
    const latest = readItem(key);
    if (snapshot && latest === raw) return false;
    raw = latest;
    snapshot = { value: parse(raw), saveFailed: false };
    return true;
  };

  const sync = () => { if (refresh()) notify(); };
  const onStorage = (e) => { if (e.key === key || e.key === null) sync(); };

  const getSnapshot = () => {
    if (!snapshot) refresh();
    return snapshot;
  };

  return {
    getSnapshot,
    // Takes a value or an updater function, like a React state setter.
    set: (next) => {
      refresh();
      const value = typeof next === 'function' ? next(snapshot.value) : next;
      const text = JSON.stringify(value);
      const saved = writeItem(key, text);
      if (saved) raw = text;
      snapshot = { value, saveFailed: !saved };
      notify();
    },
    subscribe: (listener) => {
      if (listeners.size === 0 && hasTabs()) {
        window.addEventListener('storage', onStorage);
        // Suspended tabs can miss storage events, so check again when one is shown.
        document.addEventListener('visibilitychange', sync);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && hasTabs()) {
          window.removeEventListener('storage', onStorage);
          document.removeEventListener('visibilitychange', sync);
        }
      };
    },
  };
};

// { value, saveFailed } of a store, re-rendering when it changes.
export const useStore = (store) => useSyncExternalStore(store.subscribe, store.getSnapshot);
