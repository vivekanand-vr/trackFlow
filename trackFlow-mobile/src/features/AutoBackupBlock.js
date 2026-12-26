import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useStore } from '../utils/storage';
import { chooseFile, chooseFolder } from '../platform/autoBackup';
import { ActionRow, Notice } from '../ui/bits';
import Button from '../ui/Button';
import { Layer, Sheet, useClose } from '../ui/Layer';
import { Strong } from '../ui/Text';
import { useToast } from '../ui/Toast';
import { autoBackupStore, turnOffAutoBackup, turnOnAutoBackup, KEEP_BACKUPS } from './autoBackup';
import BackupBlock from './BackupBlock';

const Places = () => {
  const close = useClose();
  const toast = useToast();
  const use = (choose) => close(async () => {
    try {
      const place = await choose();
      if (!place) return;
      const saved = await turnOnAutoBackup(place);
      toast(saved ? 'Automatic backup is on' : "Couldn't save there. Choose another place.", { error: !saved });
    } catch (err) {
      console.warn(err);
      toast("This place can't be used for backups. Choose another one.", { error: true });
    }
  });
  return (
    <>
      <ActionRow
        icon="upload-cloud"
        title="Google Drive or another cloud"
        description="One file, replaced each time. Safe if you lose your phone. Pick your cloud from the ☰ menu on the next screen."
        onPress={() => use(chooseFile)}
      />
      <ActionRow
        icon="folder"
        title="A folder on this phone"
        description={`A copy for each of the last ${KEEP_BACKUPS} days you made changes. Lost if you lose your phone.`}
        onPress={() => use(chooseFolder)}
      />
    </>
  );
};

// Turning automatic backup on and off, on the Backup screen.
const AutoBackupBlock = () => {
  const { value: place } = useStore(autoBackupStore);
  const toast = useToast();
  const [choosing, setChoosing] = useState(false);
  const off = () => {
    turnOffAutoBackup();
    toast('Automatic backup is off');
  };

  return (
    <>
      <BackupBlock
        icon="refresh-cw"
        title="Automatic backup"
        action={(
          <View style={styles.action}>
            {place?.failed && (
              <Notice tone="red" icon="alert-circle">
                The last backup couldn&apos;t be saved. The {place.kind} may have been moved or deleted. Choose it again.
              </Notice>
            )}
            {place ? (
              <View style={styles.buttons}>
                <Button label="Turn off" grow onPress={off} />
                <Button label="Change place" variant={place.failed ? 'primary' : 'secondary'} grow onPress={() => setChoosing(true)} />
              </View>
            ) : <Button icon="refresh-cw" label="Turn on" onPress={() => setChoosing(true)} />}
          </View>
        )}
      >
        {place
          ? <>Saved to <Strong>{place.name}</Strong> whenever you leave the app after changing something.</>
          : 'Saves a copy by itself whenever you leave the app after changing something.'}
      </BackupBlock>
      {choosing && (
        <Layer>
          <Sheet title="Where should backups go?" onClose={() => setChoosing(false)}><Places /></Sheet>
        </Layer>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  action: { gap: 12 },
  buttons: { flexDirection: 'row', gap: 8 },
});

export default AutoBackupBlock;
