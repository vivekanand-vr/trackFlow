import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { isApp, pickFile, PLACE } from '../../platform/files';
import { useProfiles } from '../../utils/profilesContext';
import { RESUME_EXTENSIONS, RESUME_MIME_TYPES, MAX_RESUME_BYTES, formatBytes } from '../../utils/resumes';
import { ConfirmSheet } from '../../ui/bits';
import Button, { IconButton } from '../../ui/Button';
import Field from '../../ui/Field';
import Icon from '../../ui/Icon';
import { Layer } from '../../ui/Layer';
import Text, { Strong } from '../../ui/Text';
import { useTheme } from '../../ui/theme';
import { useFiles } from '../files';

// Upload, replace, open, save or remove the resume of one pitch profile.
const ResumeField = ({ pitch, hint }) => {
  const { c } = useTheme();
  const { getResume, uploadResume, deleteResume } = useProfiles();
  const { deliver } = useFiles();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmRemove, setConfirmRemove] = useState(false);
  const resume = getResume(pitch.id);

  const run = async (action) => {
    setIsBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err?.message || `Couldn't save the change ${PLACE}. It may be out of space.`);
    } finally {
      setIsBusy(false);
    }
  };

  const upload = () => run(async () => {
    const file = await pickFile({ types: RESUME_MIME_TYPES, extensions: RESUME_EXTENSIONS });
    if (file) await uploadResume(pitch.id, file);
  });

  return (
    <Field label="Resume" hint={hint} error={error}>
      <View style={[styles.box, { borderColor: c.border, backgroundColor: resume ? c.card : c.sunken }, !resume && styles.dashed]}>
        <Icon name="file-text" size={18} color={c.muted} />
        <View style={styles.text}>
          {resume ? (
            <>
              <Text variant="small" weight={600} numberOfLines={1}>{resume.name}</Text>
              <Text variant="caption" color={c.muted}>{formatBytes(resume.size)}</Text>
            </>
          ) : (
            <Text variant="small" color={c.muted}>PDF or Word, up to {formatBytes(MAX_RESUME_BYTES)}</Text>
          )}
        </View>
        {resume && (
          <IconButton
            icon={isApp ? 'external-link' : 'download'}
            size={16}
            label={isApp ? 'Open, save or share resume' : 'Download resume'}
            onPress={() => deliver(resume, { title: 'Resume', openLabel: 'Open' })}
          />
        )}
        {resume && <IconButton icon="trash-2" size={16} label="Remove resume" onPress={() => setConfirmRemove(true)} disabled={isBusy} />}
        {/* The file picker can sit open for a while, so the button stays usable meanwhile. */}
        <Button size="sm" icon="upload" label={resume ? undefined : 'Upload'} accessibilityLabel={resume ? 'Replace resume' : 'Upload resume'} onPress={upload} />
      </View>
      {confirmRemove && (
        <Layer>
          <ConfirmSheet
            title="Remove resume?"
            actions={[{ label: 'Remove', variant: 'danger', onPress: () => run(() => deleteResume(pitch.id)) }]}
            onClose={() => setConfirmRemove(false)}
          >
            <Text color={c.body}><Strong>{resume?.name}</Strong> will be removed from the {pitch.name} profile.</Text>
          </ConfirmSheet>
        </Layer>
      )}
    </Field>
  );
};

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 14, paddingLeft: 14, paddingRight: 10, minHeight: 60 },
  dashed: { borderStyle: 'dashed' },
  text: { flex: 1, minWidth: 0, marginLeft: 8 },
});

export default ResumeField;
