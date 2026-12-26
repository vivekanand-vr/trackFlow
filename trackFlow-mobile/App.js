import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { SafeAreaProvider, initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import { clearOutgoing } from './src/platform/files';
import { useAppFonts } from './src/platform/fonts';
import BackupScreen from './src/screens/BackupScreen';
import InsightsScreen from './src/screens/InsightsScreen';
import JobsScreen from './src/screens/JobsScreen';
import { BackupProvider, useBackup } from './src/features/backup';
import BackupReminder from './src/features/BackupReminder';
import EmailDrafter from './src/features/email/EmailDrafter';
import { FilesProvider } from './src/features/files';
import ProfilesProvider from './src/features/profile/ProfilesProvider';
import ProfileView from './src/features/profile/ProfileView';
import SaveFailedBanner from './src/features/SaveFailedBanner';
import Icon from './src/ui/Icon';
import { LayerOutlet, LayerProvider, useBack } from './src/ui/Layer';
import Text from './src/ui/Text';
import { useTheme } from './src/ui/theme';
import { ToastOutlet, ToastProvider } from './src/ui/Toast';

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
  const { isStale } = useBackup();
  return (
    <View accessibilityRole="tablist" style={[styles.tabs, { backgroundColor: c.card, borderColor: c.border, paddingBottom: insets.bottom }]}>
      {TABS.map(({ key, label, icon }) => {
        const isActive = key === active;
        const needsAttention = key === 'backup' && isStale;
        return (
          <Pressable
            key={key}
            onPress={() => onChange(key)}
            accessibilityRole="tab"
            accessibilityLabel={needsAttention ? `${label}, export due` : label}
            accessibilityState={{ selected: isActive }}
            aria-selected={isActive}
            style={styles.tab}
          >
            <View style={styles.tabIcon}>
              {/* Always there: Android drops the rounded corners of a background that's added later. */}
              <View style={[StyleSheet.absoluteFill, styles.tabPill, { backgroundColor: c.sunken, opacity: isActive ? 1 : 0 }]} />
              <Icon name={icon} size={20} color={isActive ? c.ink : c.muted} />
              {needsAttention && <View style={[styles.badge, { backgroundColor: tone('orange').solid, borderColor: c.card }]} />}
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

  return (
    <View style={styles.fill}>
      <View style={styles.fill}>
        {TABS.filter(tab => opened.includes(tab.key)).map(({ key, Screen }) => (
          <View key={key} style={[styles.fill, key !== active && styles.hidden]}><Screen /></View>
        ))}
      </View>
      {!keyboardVisible && <TabBar active={active} onChange={open} />}
      <BackupReminder />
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
                  <LayerOutlet banner={<SaveFailedBanner />} overlay={<ToastOutlet />}>
                    <Main />
                  </LayerOutlet>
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
