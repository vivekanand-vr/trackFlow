import { useState } from 'react';
import { isApp, PLACE } from '../platform/files';
import Button from '../ui/Button';
import { Layer, Sheet } from '../ui/Layer';
import Text from '../ui/Text';
import { useTheme } from '../ui/theme';
import { useBackup } from './backup';

// Shown when the app opens if there's data that hasn't been exported recently.
const BackupReminder = () => {
  const { c } = useTheme();
  const { exportAll, exportDays, isStale } = useBackup();
  const [open, setOpen] = useState(isStale);
  if (!open) return null;
  return (
    <Layer>
      <Sheet
        title="Back up your applications"
        onClose={() => setOpen(false)}
        footer={(close) => (
          <>
            <Button label="Remind me later" grow onPress={() => close()} />
            <Button label="Export now" icon="download" variant="primary" grow onPress={() => close(exportAll)} />
          </>
        )}
      >
        <Text color={c.body}>
          {exportDays === null ? "You haven't exported your applications yet." : `Your last backup was ${exportDays} days ago.`}
          {` Your data lives only ${PLACE}, so ${isApp ? 'uninstalling the app or clearing its storage' : 'clearing the browser cache'} will erase it.`}
        </Text>
      </Sheet>
    </Layer>
  );
};

export default BackupReminder;
