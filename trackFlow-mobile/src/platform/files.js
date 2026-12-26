// Getting files in and out of the app. On the web: file inputs, downloads and links.

export const PLACE = 'in this browser';
export const isApp = false;

// Let the user choose a file. Resolves to { name, size, readText, readContent } or null.
// types: MIME types; extensions: ['.pdf', …]
export const pickFile = ({ extensions }) => new Promise(resolve => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = extensions.join(',');
  input.addEventListener('cancel', () => resolve(null));
  input.addEventListener('change', () => {
    const file = input.files[0];
    resolve(file ? fromBrowserFile(file) : null);
  });
  input.click();
});

export const fromBrowserFile = (file) => ({
  name: file.name,
  size: file.size,
  readText: () => file.text(),
  // Copy the contents, so the resume doesn't depend on the original file staying where it is.
  readContent: async (type) => new Blob([await file.arrayBuffer()], { type }),
});

// file: { name, type, text } or { name, type, content } (content as in resumeStore)
const toBlob = ({ type, text, content }) => content ?? new Blob([text], { type });

export const download = async (file) => {
  const url = URL.createObjectURL(toBlob(file));
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const toShareable = (file) => new File([toBlob(file)], file.name, { type: file.type });

export const canShare = (file) => Boolean(navigator.canShare?.({ files: [toShareable(file)] }));

// Resolves to false when the share menu was closed without choosing an app.
export const share = async (file, { title, text } = {}) => {
  try {
    await navigator.share({ files: [toShareable(file)], title, text });
    return true;
  } catch (err) {
    if (err.name === 'AbortError') return false;
    throw err;
  }
};

// Nothing is left behind by a download.
export const clearOutgoing = () => {};
