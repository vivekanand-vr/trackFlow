import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isApp } from '../platform/files';
import { jobsStore } from '../utils/jobs';
import { useProfiles } from '../utils/profilesContext';
import { useStore } from '../utils/storage';
import Button from '../ui/Button';
import Icon from '../ui/Icon';
import Text, { Strong } from '../ui/Text';
import { useTheme } from '../ui/theme';
import { useBackup } from './backup';

// Shown above everything, popups included, while changes can't be saved.
const SaveFailedBanner = () => {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { exportAll } = useBackup();
  const { saveFailed: jobsFailed } = useStore(jobsStore);
  const { saveFailed: profilesFailed } = useProfiles();
  const saveFailed = jobsFailed || profilesFailed;

  useEffect(() => {
    if (!saveFailed || Platform.OS !== 'web') return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saveFailed]);

  if (!saveFailed) return null;
  return (
    <View accessibilityRole="alert" style={[styles.banner, { backgroundColor: c.danger, paddingTop: insets.top + 10 }]}>
      <Icon name="alert-triangle" size={18} color={c.onDanger} />
      <Text variant="small" color={c.onDanger} style={styles.text}>
        <Strong color={c.onDanger}>Your latest changes aren&apos;t saved.</Strong> Storage is full{isApp ? '' : ' or blocked'}. Export before closing {isApp ? 'the app' : 'this tab'}.
      </Text>
      <Button size="sm" label="Export" onPress={exportAll} />
    </View>
  );
};

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 10 },
  text: { flex: 1 },
});

export default SaveFailedBanner;
