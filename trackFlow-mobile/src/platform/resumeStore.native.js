// Where resume files are kept. On Android: ordinary files in the app's private folder, plus an
// index of which profile each belongs to.
//
// `content` is { uri } for a file on disk, or { base64 } for one just read from an import.
import { Directory, File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { getItem, setItem } from './kv';

const INDEX_KEY = 'resumeIndex';
const folder = () => new Directory(Paths.document, 'resumes');

const readIndex = () => {
  try {
    const index = JSON.parse(getItem(INDEX_KEY) || '[]');
    return Array.isArray(index) ? index : [];
  } catch {
    return [];
  }
};

export const loadResumes = async () => readIndex().flatMap(({ fileName, ...resume }) => {
  const file = new File(folder(), fileName);
  return file.exists ? [{ ...resume, content: { uri: file.uri } }] : [];
});

const removeFile = (fileName) => {
  try {
    new File(folder(), fileName).delete();
  } catch {
    // An unlisted leftover file does no harm.
  }
};

// New files are written before the index changes and old ones deleted after, so if anything
// fails along the way the resumes saved before are still intact.
export const changeResumes = async ({ put = [], remove = [] }) => {
  folder().create({ intermediates: true, idempotent: true });
  const added = [];
  try {
    for (const { content, ...resume } of put) {
      const fileName = `${randomUUID()}.${resume.name.split('.').pop().toLowerCase()}`;
      added.push({ ...resume, fileName });
      const file = new File(folder(), fileName);
      if (content.uri) await new File(content.uri).copy(file);
      else {
        file.create();
        await file.write(content.base64, { encoding: 'base64' });
      }
    }
    const index = readIndex();
    const replaced = new Set([...remove, ...put.map(r => r.pitchId)]);
    setItem(INDEX_KEY, JSON.stringify([...index.filter(r => !replaced.has(r.pitchId)), ...added]));
    index.filter(r => replaced.has(r.pitchId)).forEach(r => removeFile(r.fileName));
  } catch (err) {
    added.forEach(r => removeFile(r.fileName));
    throw err;
  }
};

export const contentFromBase64 = (base64) => ({ base64 });
export const contentToBase64 = async (content) => content.base64 ?? new File(content.uri).base64();

// There are no other tabs to keep in step, and Android never clears an app's own files.
export const watchResumes = () => ({ announce: () => {}, stop: () => {} });
export const requestPersistentStorage = () => {};
