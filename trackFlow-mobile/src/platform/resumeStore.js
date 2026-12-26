// Where resume files are kept. On the web: Blobs in IndexedDB, because localStorage is
// limited to about 5 MB in total.
import { base64ToBytes, bytesToBase64 } from '../utils/base64';

const DB_NAME = 'trackflow';
const STORE = 'resumes';

const openDb = () => new Promise((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'pitchId' });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

// Run `work` in one transaction, so its changes are saved together or not at all.
const withStore = async (mode, work) => {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request?.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
};

// Saved with the Blob under `blob`, as the original web app does.
export const loadResumes = async () => {
  const saved = await withStore('readonly', store => store.getAll());
  return saved.map(({ blob, ...resume }) => ({ ...resume, content: blob }));
};

export const changeResumes = ({ put = [], remove = [] }) => withStore('readwrite', store => {
  remove.forEach(id => store.delete(id));
  put.forEach(({ content, ...resume }) => store.put({ ...resume, blob: content }));
});

export const contentFromBase64 = (base64, type) => new Blob([base64ToBytes(base64)], { type });
export const contentToBase64 = async (blob) => bytesToBase64(new Uint8Array(await blob.arrayBuffer()));

// Tell other open tabs when a resume changes, so an old one is never sent.
export const watchResumes = (onChange) => {
  const channel = new BroadcastChannel('trackflow-resumes');
  channel.onmessage = onChange;
  return { announce: () => channel.postMessage('changed'), stop: () => channel.close() };
};

// Ask the browser not to clear this site's data when the device runs low on space.
export const requestPersistentStorage = () => navigator.storage?.persist?.().catch(() => false);
