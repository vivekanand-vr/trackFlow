// Getting files in and out of the app. On Android: the system file picker, "Save as" screen,
// share sheet and mail apps (see modules/trackflow-files).
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import TrackFlowFiles from '../../modules/trackflow-files';

export const PLACE = 'on this device';
export const isApp = true;

export const pickFile = async ({ types }) => {
  const { canceled, assets } = await DocumentPicker.getDocumentAsync({ type: types, copyToCacheDirectory: true });
  if (canceled || !assets?.length) return null;
  const [{ name, uri }] = assets;
  const file = new File(uri);
  return {
    name,
    size: file.size,
    readText: () => file.text(),
    readContent: async () => ({ uri }),
  };
};

// Other apps can only read a file that exists under its proper name, so each one gets its own
// folder in the cache, which Android empties when space runs low.
const outgoing = () => new Directory(Paths.cache, 'outgoing');

export const clearOutgoing = () => {
  try {
    if (outgoing().exists) outgoing().delete();
  } catch {
    // Only a cache.
  }
};

const prepare = async ({ name, text, content }) => {
  const folder = new Directory(outgoing(), String(Date.now()));
  folder.create({ intermediates: true, idempotent: true });
  // Characters that file systems refuse.
  const file = new File(folder, name.replace(/[/\\:*?"<>|]/g, '_'));
  if (content?.uri) await new File(content.uri).copy(file);
  else {
    file.create({ overwrite: true });
    await file.write(text);
  }
  return file.uri;
};

// Both resolve to false when the user backs out.
export const saveAs = async (file) => TrackFlowFiles.saveAs(await prepare(file), file.name, file.type);
export const share = async (file, { title, text } = {}) =>
  TrackFlowFiles.share(await prepare(file), { mimeType: file.type, title: title || file.name, text });

// Both resolve to false when no installed app can do it.
export const open = async (file) => TrackFlowFiles.open(await prepare(file), file.type);
export const composeEmail = async ({ to, subject, body, attachment, packageName }) =>
  TrackFlowFiles.composeEmail({
    to, subject, body, packageName,
    ...(attachment && { attachmentUri: await prepare(attachment), attachmentType: attachment.type }),
  });

export const canShare = () => true;
