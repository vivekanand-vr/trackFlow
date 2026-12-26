// Resume files, at most one per pitch profile.
// A resume is { pitchId, name, type, size, updatedAt, content }, where `content` is whatever
// the platform keeps files as: a Blob on the web, a file path on Android (see platform/resumeStore).

import { contentFromBase64, contentToBase64 } from '../platform/resumeStore';
import { decodedSize } from './base64';

export { loadResumes, changeResumes } from '../platform/resumeStore';

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

// The type is taken from the extension: file pickers often leave it empty for Word files.
const RESUME_TYPES = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};
export const RESUME_MIME_TYPES = Object.values(RESUME_TYPES);
export const RESUME_EXTENSIONS = Object.keys(RESUME_TYPES).map(ext => `.${ext}`);

const typeOf = (name) => RESUME_TYPES[name.split('.').pop().toLowerCase()];

export const formatBytes = (bytes) =>
  (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

// Check a chosen file, { name, size, readContent }, and turn it into a resume.
// Throws an Error with a readable message.
export const createResume = async (pitchId, file) => {
  const type = typeOf(file.name);
  if (!type) throw new Error('Choose a PDF or Word file (.pdf, .doc or .docx).');
  if (file.size === 0) throw new Error('This file is empty.');
  if (file.size > MAX_RESUME_BYTES) {
    throw new Error(`This file is ${formatBytes(file.size)}. The limit is ${formatBytes(MAX_RESUME_BYTES)}.`);
  }
  return {
    pitchId, name: file.name, type, size: file.size, updatedAt: new Date().toISOString(), content: await file.readContent(type),
  };
};

// Resumes as plain JSON for an export file.
export const serializeResumes = (resumes) => Promise.all(
  resumes.map(async ({ pitchId, name, updatedAt, content }) => ({ pitchId, name, updatedAt, data: await contentToBase64(content) }))
);

const parseResume = ({ pitchId, name, updatedAt, data }) => {
  const type = typeOf(name);
  const base64 = data.replace(/\s/g, '');
  const size = decodedSize(base64);
  if (!type || !size || size > MAX_RESUME_BYTES) return null;
  return {
    pitchId,
    name,
    type,
    size,
    updatedAt: typeof updatedAt === 'string' ? updatedAt : '',
    content: contentFromBase64(base64, type),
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
