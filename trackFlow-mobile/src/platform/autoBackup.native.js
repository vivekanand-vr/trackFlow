// Writing backups to a place the user chose once, without asking again.
import { digestStringAsync, CryptoDigestAlgorithm } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import TrackFlowFiles from '../../modules/trackflow-files';

export const canAutoBackup = true;
const PREFIX = 'trackflow-auto-';
const JSON_TYPE = 'application/json';

// Both resolve to { kind, uri, name }, or null when the user backed out.
const choose = async (kind, fileName) => {
  const place = await TrackFlowFiles.chooseBackupPlace(fileName, JSON_TYPE);
  return place && { kind, uri: place.uri, name: place.name || (kind === 'folder' ? 'your folder' : fileName) };
};
export const chooseFolder = () => choose('folder', null);
export const chooseFile = () => choose('file', 'trackflow-backup.json');
export const forgetPlace = ({ uri }) => TrackFlowFiles.forgetPlace(uri);

export const writeBackup = async ({ kind, uri }, { text, date, keep }) => {
  const source = new File(Paths.cache, 'auto-backup.json');
  try {
    source.create({ overwrite: true });
    await source.write(text);
    if (kind === 'folder') await TrackFlowFiles.writeBackupToFolder(uri, source.uri, PREFIX, date, keep);
    else await TrackFlowFiles.writeBackupToFile(uri, source.uri);
  } finally {
    if (source.exists) source.delete();
  }
};

export const fingerprint = (text) => digestStringAsync(CryptoDigestAlgorithm.SHA256, text);
