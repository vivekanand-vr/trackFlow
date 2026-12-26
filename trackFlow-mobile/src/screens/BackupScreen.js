import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { PLACE } from '../platform/files';
import { jobsStore, parseImportFile, relativeDays } from '../utils/jobs';
import { useProfiles } from '../utils/profilesContext';
import { useStore } from '../utils/storage';
import { Card, Notice } from '../ui/bits';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import { Layer } from '../ui/Layer';
import Screen from '../ui/Screen';
import Text from '../ui/Text';
import { useTheme } from '../ui/theme';
import { joinList, pickJson, plural, useBackup } from '../features/backup';
import { importJobs } from '../features/jobs/jobActions';
import { ImportConflictSheet } from '../features/profile/ProfileView';

const describe = ({ jobs, profiles }) => joinList([
  jobs && plural(jobs.length, 'application'),
  profiles?.pitchProfiles.length > 0 && plural(profiles.pitchProfiles.length, 'pitch profile'),
  profiles?.resumes?.length > 0 && plural(profiles.resumes.length, 'resume'),
  profiles?.sender && 'your details',
]);

const Block = ({ icon, title, children, action }) => {
  const { c } = useTheme();
  return (
    <Card style={styles.block}>
      <View style={styles.blockHead}>
        <View style={[styles.icon, { backgroundColor: c.sunken }]}><Icon name={icon} size={19} /></View>
        <View style={styles.flex}>
          <Text variant="heading" accessibilityRole="header">{title}</Text>
          <Text variant="small" color={c.muted} style={styles.blockText}>{children}</Text>
        </View>
      </View>
      {action}
    </Card>
  );
};

// Export and import everything: applications, email profiles and resumes. Also reads older
// job-only exports and profiles-only files.
const BackupScreen = () => {
  const { c, tone } = useTheme();
  const { value: jobs } = useStore(jobsStore);
  const { pitches, importProfiles } = useProfiles();
  const { exportAll, exportDays, isStale } = useBackup();
  const [pendingImport, setPendingImport] = useState(null); // { jobs, profiles }
  const [message, setMessage] = useState(null); // { error?, text }
  const hasData = jobs.length > 0 || pitches.length > 0;

  const applyImport = async (parsed, mode) => {
    if (parsed.jobs) importJobs(parsed.jobs, mode);
    try {
      if (parsed.profiles) await importProfiles(parsed.profiles, mode);
    } catch {
      setMessage({ error: true, text: `Everything was imported except the resumes, which couldn't be saved ${PLACE}.` });
      return;
    }
    setMessage({ text: `Imported ${describe(parsed) || 'nothing new'}.` });
  };

  const importFile = async () => {
    setMessage(null);
    let file;
    let text;
    try {
      file = await pickJson();
      if (!file) return;
      text = await file.readText();
    } catch {
      setMessage({ error: true, text: `Couldn't read ${file?.name || 'that file'}.` });
      return;
    }
    let parsed;
    try {
      parsed = parseImportFile(text);
    } catch (err) {
      setMessage({ error: true, text: `Couldn't import ${file.name}: ${err.message}` });
      return;
    }
    const wouldOverwrite = (parsed.jobs && jobs.length > 0) || (parsed.profiles && pitches.length > 0);
    // Nothing to overwrite: merge, which also keeps any details you've already filled in.
    if (wouldOverwrite) setPendingImport(parsed);
    else await applyImport(parsed, 'merge');
  };

  const existing = joinList([
    pendingImport?.jobs && jobs.length > 0 && plural(jobs.length, 'application'),
    pendingImport?.profiles && pitches.length > 0 && plural(pitches.length, 'pitch profile'),
  ]);

  return (
    <Screen title="Backup" description={`Stored ${PLACE} only`}>
      <View style={styles.blocks}>
        {message && (
          <Notice tone={message.error ? 'red' : 'emerald'} icon={message.error ? 'alert-circle' : 'check-circle'} onDismiss={() => setMessage(null)}>
            {message.text}
          </Notice>
        )}

        {jobs.length > 0 && (
          <Card style={styles.status}>
            <View style={[styles.statusDot, { backgroundColor: tone(isStale ? 'orange' : 'emerald').solid }]} />
            <Text variant="small" color={c.body} style={styles.flex}>Last export</Text>
            <Text variant="small" weight={700} color={isStale ? tone('orange').fg : c.ink}>{relativeDays(exportDays)}</Text>
          </Card>
        )}

        <Block
          icon="download"
          title="Export"
          action={<Button variant={isStale ? 'primary' : 'secondary'} icon="download" label="Export everything" disabled={!hasData} onPress={exportAll} />}
        >
          Your applications, email profiles and resumes in one file. Keep it safe: anyone who has it can read it.
        </Block>

        <Block
          icon="upload"
          title="Import"
          action={<Button icon="upload" label="Choose a file" onPress={importFile} />}
        >
          Opens files exported from this app or from TrackFlow on the web, including older ones.
        </Block>

        <View style={styles.tip}>
          <Icon name="repeat" size={16} color={c.muted} style={styles.tipIcon} />
          <Text variant="small" color={c.muted} style={styles.flex}>
            To move between your phone and the web, export in one and import in the other. Choose Merge to keep what&apos;s already there.
          </Text>
        </View>
      </View>

      {pendingImport && (
        <Layer>
          <ImportConflictSheet
            title={`Import ${describe(pendingImport)}?`}
            existing={existing}
            onChoose={(mode) => applyImport(pendingImport, mode)}
            onClose={() => setPendingImport(null)}
          />
        </Layer>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  blocks: { gap: 14 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, minHeight: 50 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  block: { padding: 18, gap: 18 },
  blockHead: { flexDirection: 'row', gap: 14 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  blockText: { marginTop: 2 },
  tip: { flexDirection: 'row', gap: 10, paddingHorizontal: 6, paddingTop: 4 },
  tipIcon: { marginTop: 1 },
});

export default BackupScreen;
