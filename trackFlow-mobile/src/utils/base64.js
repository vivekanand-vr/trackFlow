const CHUNK = 0x8000; // String.fromCharCode has an argument limit

export const bytesToBase64 = (bytes) => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return btoa(binary);
};

export const base64ToBytes = (base64) => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
};

// How many bytes some base64 text holds, or null if it isn't valid base64.
export const decodedSize = (base64) => {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) return null;
  const characters = base64.replace(/=+$/, '').length;
  return characters % 4 === 1 ? null : Math.floor((characters * 3) / 4);
};
