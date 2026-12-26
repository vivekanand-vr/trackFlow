// A browser can't write to a folder on its own.
export const canAutoBackup = false;
export const chooseFolder = async () => null;
export const chooseFile = async () => null;
export const forgetPlace = async () => {};
export const writeBackup = async () => {};
export const fingerprint = async (text) => text;
