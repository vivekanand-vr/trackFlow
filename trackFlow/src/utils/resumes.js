// Resume files, at most one per pitch profile.
// They live in IndexedDB rather than localStorage, which is limited to about 5 MB in total.
// A resume is { pitchId, name, type, size, updatedAt, blob }.

const DB_NAME = 'trackflow';
const STORE = 'resumes';

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

// The type is taken from the extension: browsers often leave file.type empty for Word files.
const RESUME_TYPES = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};
export const RESUME_ACCEPT = Object.keys(RESUME_TYPES).map(ext => `.${ext}`).join(',');

const typeOf = (name) => RESUME_TYPES[name.split('.').pop().toLowerCase()];

export const formatBytes = (bytes) =>
  (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

// ---------- Storage ----------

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

export const loadResumes = () => withStore('readonly', store => store.getAll());

export const changeResumes = ({ put = [], remove = [] }) => withStore('readwrite', store => {
  remove.forEach(id => store.delete(id));
  put.forEach(resume => store.put(resume));
});

// Ask the browser not to clear this site's data when the device runs low on space.
export const requestPersistentStorage = () => navigator.storage?.persist?.().catch(() => false);

// ---------- Files ----------

// Check a chosen file and turn it into a resume. Throws an Error with a readable message.
export const createResume = async (pitchId, file) => {
  const type = typeOf(file.name);
  if (!type) throw new Error('Choose a PDF or Word file (.pdf, .doc or .docx).');
  if (file.size === 0) throw new Error('This file is empty.');
  if (file.size > MAX_RESUME_BYTES) {
    throw new Error(`This file is ${formatBytes(file.size)}. The limit is ${formatBytes(MAX_RESUME_BYTES)}.`);
  }
  // Copy the contents, so the resume doesn't depend on the original file staying where it is.
  const blob = new Blob([await file.arrayBuffer()], { type });
  return { pitchId, name: file.name, type, size: blob.size, updatedAt: new Date().toISOString(), blob };
};

export const blobToBase64 = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(',') + 1));
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

// Resumes as plain JSON for an export file.
export const serializeResumes = (resumes) => Promise.all(
  resumes.map(async ({ pitchId, name, updatedAt, blob }) => ({ pitchId, name, updatedAt, data: await blobToBase64(blob) }))
);

const parseResume = ({ pitchId, name, updatedAt, data }) => {
  const type = typeOf(name);
  const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
  if (!type || bytes.length === 0 || bytes.length > MAX_RESUME_BYTES) return null;
  return {
    pitchId,
    name,
    type,
    size: bytes.length,
    updatedAt: typeof updatedAt === 'string' ? updatedAt : '',
    blob: new Blob([bytes], { type }),
  };
};

// Read the resumes in an imported file, skipping damaged ones and any without a matching profile.
// Returns null when the file has no resume list, as in exports from before resumes existed.
export const parseResumes = (list, pitches) => {
  if (!Array.isArray(list)) return null;
  const ids = new Set(pitches.map(p => p.id));
  return list.flatMap(entry => {
    try {
      const resume = ids.has(entry.pitchId) ? parseResume(entry) : null;
      return resume ? [resume] : [];
    } catch {
      return [];
    }
  });
};
