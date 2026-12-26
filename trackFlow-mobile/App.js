import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { SafeAreaProvider, initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import { clearOutgoing } from './src/platform/files';
import { useOpenedReminder } from './src/platform/notifications';
import { useShared } from './src/platform/shared';
import { useAppFonts } from './src/platform/fonts';
import BackupScreen from './src/screens/BackupScreen';
import InsightsScreen from './src/screens/InsightsScreen';
import JobsScreen from './src/screens/JobsScreen';
import { useAutoBackupRunner } from './src/features/autoBackup';
import { BackupProvider, useBackup } from './src/features/backup';
import BackupReminder from './src/features/BackupReminder';
import EmailDrafter from './src/features/email/EmailDrafter';
import { FilesProvider } from './src/features/files';
import JobForm from './src/features/jobs/JobForm';
import ProfilesProvider from './src/features/profile/ProfilesProvider';
import ProfileView from './src/features/profile/ProfileView';
import { RemindersProvider } from './src/features/reminders';
import SaveFailedBanner from './src/features/SaveFailedBanner';
import Icon from './src/ui/Icon';
import { Layer, LayerOutlet, LayerProvider, useBack } from './src/ui/Layer';
import Text from './src/ui/Text';
import { useTheme } from './src/ui/theme';
import { ToastOutlet, ToastProvider, useToast } from './src/ui/Toast';
import { randomUUID } from './src/platform/random';
import { parseSharedJob } from './src/utils/sharedJob';

SplashScreen.preventAutoHideAsync();

const TABS = [
  { key: 'jobs', label: 'Jobs', icon: 'briefcase', Screen: JobsScreen },
  { key: 'insights', label: 'Insights', icon: 'bar-chart-2', Screen: InsightsScreen },
  { key: 'email', label: 'Email', icon: 'mail', Screen: EmailDrafter },
  { key: 'profile', label: 'Profile', icon: 'user', Screen: ProfileView },
  { key: 'backup', label: 'Backup', icon: 'hard-drive', Screen: BackupScreen },
];

const useKeyboardVisible = () => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const subscriptions = [
      Keyboard.addListener('keyboardDidShow', () => setVisible(true)),
      Keyboard.addListener('keyboardDidHide', () => setVisible(false)),
    ];
    return () => subscriptions.forEach(s => s.remove());
  }, []);
  return visible;
};

const TabBar = ({ active, onChange }) => {
  const { c, tone } = useTheme();
  const insets = useSafeAreaInsets();
  const { needsAttention } = useBackup();
  return (
    <View accessibilityRole="tablist" style={[styles.tabs, { backgroundColor: c.card, borderColor: c.border, paddingBottom: insets.bottom }]}>
      {TABS.map(({ key, label, icon }) => {
        const isActive = key === active;
        const hasBadge = key === 'backup' && needsAttention;
        return (
          <Pressable
            key={key}
            onPress={() => onChange(key)}
            accessibilityRole="tab"
            accessibilityLabel={hasBadge ? `${label}, needs attention` : label}
            accessibilityState={{ selected: isActive }}
            aria-selected={isActive}
            style={styles.tab}
          >
            <View style={styles.tabIcon}>
              {/* Always there: Android drops the rounded corners of a background that's added later. */}
              <View style={[StyleSheet.absoluteFill, styles.tabPill, { backgroundColor: c.sunken, opacity: isActive ? 1 : 0 }]} />
              <Icon name={icon} size={20} color={isActive ? c.ink : c.muted} />
              {hasBadge && <View style={[styles.badge, { backgroundColor: tone('orange').solid, borderColor: c.card }]} />}
            </View>
            <Text variant="caption" weight={isActive ? 600 : 500} color={isActive ? c.ink : c.muted} style={styles.tabLabel}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const Main = () => {
  const [active, setActive] = useState('jobs');
  // Tabs are created when first opened and then kept, so a half-written email survives a detour.
  const [opened, setOpened] = useState(['jobs']);
  const keyboardVisible = useKeyboardVisible();
  const jobsRef = useRef(null);
  const toast = useToast();
  // Jobs shared from other apps. Each opens its own form on top, so nothing being typed is lost.
  const [drafts, setDrafts] = useState([]); // [{ id, draft }]

  const open = (key) => {
    Keyboard.dismiss();
    setOpened(prev => (prev.includes(key) ? prev : [...prev, key]));
    setActive(key);
  };
  // Back returns to Jobs first; from there Android closes the app.
  useBack(() => {
    if (active === 'jobs') return false;
    open('jobs');
    return true;
  });

  useAutoBackupRunner();
  useOpenedReminder(({ jobId }) => {
    open('jobs');
    if (jobId) jobsRef.current?.openJob(jobId);
    else jobsRef.current?.showFollowUps();
  });
  useShared(useCallback((shared) => {
    Keyboard.dismiss();
    const draft = parseSharedJob(shared);
    if (draft) setDrafts(prev => [...prev, { id: randomUUID(), draft }]);
    else toast('There was no link or text in what you shared.', { error: true });
  }, [toast]));

  return (
    <View style={styles.fill}>
      <View style={styles.fill}>
        {TABS.filter(tab => opened.includes(tab.key)).map(({ key, Screen }) => (
          <View key={key} style={[styles.fill, key !== active && styles.hidden]}><Screen ref={key === 'jobs' ? jobsRef : undefined} /></View>
        ))}
      </View>
      {!keyboardVisible && <TabBar active={active} onChange={open} />}
      <BackupReminder />
      {drafts.map(({ id, draft }) => (
        <Layer key={id}><JobForm draft={draft} onClose={() => setDrafts(prev => prev.filter(d => d.id !== id))} /></Layer>
      ))}
    </View>
  );
};

export default function App() {
  const { c, dark } = useTheme();
  const ready = useAppFonts();

  useEffect(() => { clearOutgoing(); }, []);
  useEffect(() => { SystemUI.setBackgroundColorAsync(c.bg); }, [c.bg]);
  useEffect(() => { if (ready) SplashScreen.hideAsync(); }, [ready]);
  if (!ready) return null;

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <NavigationBar style={dark ? 'light' : 'dark'} />
      <View style={[styles.fill, { backgroundColor: c.bg }]}>
        <ProfilesProvider>
          <ToastProvider>
            <LayerProvider>
              <FilesProvider>
                <BackupProvider>
                  <RemindersProvider>
                    <LayerOutlet banner={<SaveFailedBanner />} overlay={<ToastOutlet />}>
                      <Main />
                    </LayerOutlet>
                  </RemindersProvider>
                </BackupProvider>
              </FilesProvider>
            </LayerProvider>
          </ToastProvider>
        </ProfilesProvider>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hidden: { display: 'none' },
  tabs: { flexDirection: 'row', justifyContent: 'center', borderTopWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, maxWidth: 130, alignItems: 'center', paddingTop: 8, paddingBottom: 8, gap: 2 },
  tabPill: { borderRadius: 15 },
  tabIcon: { width: 56, height: 30, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: 11, lineHeight: 15 },
  badge: { position: 'absolute', top: 2, right: 13, width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
});
