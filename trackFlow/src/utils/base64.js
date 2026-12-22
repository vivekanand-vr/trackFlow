const CHUNK = 0x8000; // String.fromCharCode has an argument limit

export const bytesToBase64 = (bytes) => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return btoa(binary);
};

export const base64ToBytes = (base64) => Uint8Array.from(atob(base64), char => char.charCodeAt(0));

export const blobToBase64 = async (blob) => bytesToBase64(new Uint8Array(await blob.arrayBuffer()));
