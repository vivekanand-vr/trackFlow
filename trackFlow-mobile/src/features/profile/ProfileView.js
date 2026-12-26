import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { randomUUID } from '../../platform/random';
import { PLACE } from '../../platform/files';
import { STARTER_OPTIONS, createPitch, isSenderReady } from '../../utils/profiles';
import { useProfiles } from '../../utils/profilesContext';
import { Card, ConfirmSheet, EmptyState, Segmented } from '../../ui/bits';
import Button, { IconButton } from '../../ui/Button';
import { OptionSheet, Select } from '../../ui/Field';
import { Layer, Page } from '../../ui/Layer';
import Screen from '../../ui/Screen';
import Text, { Strong } from '../../ui/Text';
import { useTheme } from '../../ui/theme';
import { useToast } from '../../ui/Toast';
import { joinList, parseProfilesFile, pickJson, plural, useBackup } from '../backup';
import PitchEditor from './PitchEditor';
import SenderForm from './SenderForm';

// Your details (who the emails are from) and pitch profiles (how you present yourself for each
// kind of role). A tab of its own, and a page over the email drafter when given onClose.
const ProfileView = ({ initialTab = 'details', initialPitchId, onClose }) => {
  const { c } = useTheme();
  const toast = useToast();
  const { exportProfiles } = useBackup();
  const { sender, pitches, upsertPitch, deletePitch, importProfiles, getResume, copyResume } = useProfiles();
  const [tab, setTab] = useState(initialTab);
  const [selectedId, setSelectedId] = useState(initialPitchId || null);
  const [showStarters, setShowStarters] = useState(false);
  const [pitchToDelete, setPitchToDelete] = useState(null);
  const [pendingImport, setPendingImport] = useState(null);

  const selected = pitches.find(p => p.id === selectedId) || pitches[0] || null;
  const fail = (text) => toast(text, { error: true });

  const addPitch = (starter) => {
    const pitch = createPitch(starter);
    upsertPitch(pitch);
    setSelectedId(pitch.id);
  };

  const duplicatePitch = () => {
    const copy = {
      ...selected, id: randomUUID(), name: `${selected.name} (copy)`, highlights: [...selected.highlights], keywords: [...selected.keywords],
    };
    upsertPitch(copy);
    setSelectedId(copy.id);
    toast('Profile duplicated');
    copyResume(selected.id, copy.id).catch(() => fail("The profile was duplicated, but its resume couldn't be copied."));
  };

  const confirmDelete = () => {
    deletePitch(pitchToDelete.id).catch(() => fail("The profile was deleted, but its resume couldn't be removed."));
    setSelectedId(null);
  };

  const applyImport = async (profiles, mode) => {
    setSelectedId(profiles.pitchProfiles[0]?.id || selectedId);
    try {
      await importProfiles(profiles, mode);
    } catch {
      fail(`Your profiles were imported, but the resumes couldn't be saved ${PLACE}.`);
      return;
    }
    toast(`Imported ${joinList([
      plural(profiles.pitchProfiles.length, 'pitch profile'),
      profiles.resumes?.length > 0 && plural(profiles.resumes.length, 'resume'),
      profiles.sender && 'your details',
    ])}`);
  };

  const importFile = async () => {
    try {
      const file = await pickJson();
      if (!file) return;
      const profiles = parseProfilesFile(await file.readText());
      if (!profiles) fail(`${file.name} doesn't contain TrackFlow profiles.`);
      // Nothing to overwrite: merge, which also keeps any details you've already filled in.
      else if (pitches.length > 0) setPendingImport(profiles);
      else await applyImport(profiles, 'merge');
    } catch {
      fail("Couldn't read that file.");
    }
  };

  const tabs = [
    { value: 'details', label: 'Your details' },
    { value: 'pitches', label: `Pitch profiles${pitches.length ? ` (${pitches.length})` : ''}` },
  ];
  const Frame = onClose ? Page : Screen;

  return (
    <Frame
      title={onClose ? 'Email profile' : 'Profile'}
      description="Who you are, and how you pitch yourself"
      onClose={onClose}
      headerActions={(
        <>
          <IconButton icon="upload" label="Import profiles" onPress={importFile} />
          {(pitches.length > 0 || isSenderReady(sender)) && <IconButton icon="download" label="Export profiles" onPress={exportProfiles} />}
        </>
      )}
      toolbar={<Segmented label="Profile section" options={tabs} value={tab} onChange={setTab} stretch />}
    >
      {tab === 'details' && <SenderForm />}

      {tab === 'pitches' && !selected && (
        <Card dashed>
          <EmptyState
            icon="layers"
            title="No pitch profiles yet"
            message="A pitch profile is how you present yourself for one kind of role: an introduction, your best highlights and a one-line summary. Create one per role you apply for, or import a profiles file."
          >
            <Button variant="primary" icon="plus" label="Create a profile" onPress={() => setShowStarters(true)} />
          </EmptyState>
        </Card>
      )}

      {tab === 'pitches' && selected && (
        <View style={styles.editor}>
          <View style={styles.picker}>
            <View style={styles.flex}>
              <Select
                label="Pitch profile"
                value={selected.id}
                options={pitches.map(p => ({ value: p.id, label: p.name }))}
                onChange={setSelectedId}
              />
            </View>
            <IconButton icon="copy" size={17} label="Duplicate this profile" onPress={duplicatePitch} />
            <IconButton icon="trash-2" size={17} label="Delete this profile" onPress={() => setPitchToDelete(selected)} />
            <Button icon="plus" accessibilityLabel="New pitch profile" onPress={() => setShowStarters(true)} style={styles.new} />
          </View>
          <PitchEditor key={selected.id} pitch={selected} />
        </View>
      )}

      {showStarters && (
        <Layer>
          <OptionSheet
            title="New pitch profile"
            description="Start from a template, then make it your own"
            options={STARTER_OPTIONS}
            onPick={addPitch}
            onClose={() => setShowStarters(false)}
          />
        </Layer>
      )}

      {pitchToDelete && (
        <Layer>
          <ConfirmSheet
            title="Delete pitch profile?"
            actions={[{ label: 'Delete', variant: 'danger', onPress: confirmDelete }]}
            onClose={() => setPitchToDelete(null)}
          >
            <Text color={c.body}>
              <Strong>{pitchToDelete.name}</Strong>{getResume(pitchToDelete.id) && ' and its resume'} will be removed. This can&apos;t be undone unless you&apos;ve exported it.
            </Text>
          </ConfirmSheet>
        </Layer>
      )}

      {pendingImport && (
        <Layer>
          <ImportConflictSheet
            title={`Import ${plural(pendingImport.pitchProfiles.length, 'pitch profile')}?`}
            existing={plural(pitches.length, 'pitch profile')}
            onChoose={(mode) => applyImport(pendingImport, mode)}
            onClose={() => setPendingImport(null)}
          />
        </Layer>
      )}
    </Frame>
  );
};

// Asks how to combine an imported file with what's already here.
export const ImportConflictSheet = ({ title, existing, onChoose, onClose }) => {
  const { c } = useTheme();
  return (
    <ConfirmSheet
      title={title}
      actions={[
        { label: 'Replace', variant: 'danger', onPress: () => onChoose('replace') },
        { label: 'Merge', variant: 'primary', onPress: () => onChoose('merge') },
      ]}
      onClose={onClose}
    >
      <Text color={c.body}>You already have {existing}.</Text>
      <Text color={c.body}><Strong>Merge</Strong> keeps them and updates any with the same ID. Your details are only filled in if they&apos;re empty.</Text>
      <Text color={c.body}><Strong>Replace</Strong> deletes them and keeps only what&apos;s in the file.</Text>
    </ConfirmSheet>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  editor: { gap: 20 },
  picker: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  new: { width: 46, paddingHorizontal: 0, marginLeft: 6 },
});

export default ProfileView;
