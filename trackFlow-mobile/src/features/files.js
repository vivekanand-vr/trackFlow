// Handing a finished file to the user. On the web it downloads. On Android a sheet asks where it
// should go: a folder, another app, or (for some files) straight open.
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import * as files from '../platform/files';
import { Layer, Sheet, useClose } from '../ui/Layer';
import { ActionRow } from '../ui/bits';
import { useToast } from '../ui/Toast';

const FilesContext = createContext(null);

// deliver(file, { title, openLabel }) resolves to whether the file went anywhere.
// file: { name, type, text } or { name, type, content }
export const useFiles = () => useContext(FilesContext);

export const FilesProvider = ({ children }) => {
  const [request, setRequest] = useState(null); // { file, title, openLabel, resolve }

  const deliver = useCallback(async (file, options = {}) => {
    if (!files.isApp) {
      await files.download(file);
      return true;
    }
    return new Promise(resolve => { setRequest({ file, ...options, resolve }); });
  }, []);
  const value = useMemo(() => ({ deliver }), [deliver]);

  return (
    <FilesContext.Provider value={value}>
      {children}
      {request && (
        <Layer>
          <DestinationSheet {...request} onClose={() => setRequest(null)} />
        </Layer>
      )}
    </FilesContext.Provider>
  );
};

const Destinations = ({ file, openLabel, onDone, resolve }) => {
  const close = useClose();
  const toast = useToast();

  const run = async (action, failure) => {
    onDone.current = true; // the sheet closing no longer means "cancelled"
    close();
    try {
      resolve(await action());
    } catch (err) {
      console.warn(failure, err);
      toast(failure, { error: true });
      resolve(false);
    }
  };

  return (
    <>
      {openLabel && (
        <ActionRow
          icon="external-link"
          title={openLabel}
          description="In the default app for this kind of file"
          onPress={() => run(async () => {
            const opened = await files.open(file);
            if (!opened) toast('No app on this device can open this file. Save or share it instead.', { error: true });
            return opened;
          }, "Couldn't open the file.")}
        />
      )}
      <ActionRow
        icon="download"
        title="Save to device"
        description="Downloads, Google Drive or any folder"
        onPress={() => run(async () => {
          const saved = await files.saveAs(file);
          if (saved) toast(`Saved ${file.name}`);
          return saved;
        }, "The file couldn't be saved there. Try another folder.")}
      />
      <ActionRow
        icon="share-2"
        title="Share"
        description="Send it to another app or person"
        onPress={() => run(() => files.share(file), "Couldn't open the share menu. Save the file instead.")}
      />
    </>
  );
};

const DestinationSheet = ({ file, title, openLabel, resolve, onClose }) => {
  const [onDone] = useState(() => ({ current: false }));
  return (
    <Sheet
      title={title || 'Save file'}
      description={file.name}
      onClose={() => {
        onClose();
        if (!onDone.current) resolve(false);
      }}
    >
      <Destinations file={file} openLabel={openLabel} onDone={onDone} resolve={resolve} />
    </Sheet>
  );
};
