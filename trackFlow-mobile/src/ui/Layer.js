// Everything that opens on top of the screen: pages, sheets and dialogs.
//
// <Layer> moves its child to the top of the app. Keep the state of any text field *inside* the
// child, so typing only re-renders the layer itself.
import {
  createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
} from 'react';
import {
  Animated, BackHandler, Easing, Keyboard, PanResponder, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme';
import { IconButton } from './Button';
import Text from './Text';

const HostContext = createContext(null);
const LayersContext = createContext([]);
const CloseContext = createContext(null);

// Closes the page or sheet it's used in, with its animation.
export const useClose = () => useContext(CloseContext);

const useKeyboardHeight = () => {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setHeight(0));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return height;
};

// <LayerProvider> goes above every provider that opens layers itself, and <LayerOutlet> below
// all providers, so whatever is shown in a layer can use them.
export const LayerProvider = ({ children }) => {
  const [layers, setLayers] = useState([]);
  const api = useMemo(() => ({
    set: (id, node) => setLayers(prev => (prev.some(l => l.id === id)
      ? prev.map(l => (l.id === id ? { id, node } : l))
      : [...prev, { id, node }])),
    remove: (id) => setLayers(prev => prev.filter(l => l.id !== id)),
  }), []);
  return (
    <HostContext.Provider value={api}>
      <LayersContext.Provider value={layers}>{children}</LayersContext.Provider>
    </HostContext.Provider>
  );
};

// banner sits above everything, layers included; overlay is drawn on top of everything.
export const LayerOutlet = ({ banner, overlay, children }) => {
  const layers = useContext(LayersContext);
  const keyboardHeight = useKeyboardHeight();
  // Screen readers should only see the topmost layer.
  const hiddenIf = (hidden) => ({ 'aria-hidden': hidden, importantForAccessibility: hidden ? 'no-hide-descendants' : 'auto' });
  return (
    // The padding keeps the screen and every layer above the keyboard.
    <View style={[styles.fill, { paddingBottom: keyboardHeight }]}>
      {banner}
      <View style={styles.fill}>
        <View style={styles.fill} {...hiddenIf(layers.length > 0)}>{children}</View>
        {layers.map(({ id, node }, i) => (
          <View key={id} style={StyleSheet.absoluteFill} {...hiddenIf(i < layers.length - 1)}>{node}</View>
        ))}
        {overlay}
      </View>
    </View>
  );
};

export const Layer = ({ children }) => {
  const host = useContext(HostContext);
  const id = useId();
  useLayoutEffect(() => { host.set(id, children); });
  useLayoutEffect(() => () => host.remove(id), [host, id]);
  return null;
};

// ---------- Back button ----------

const escapeHandlers = [];
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') escapeHandlers.at(-1)?.(); });
}

// Android's back button or gesture (Escape in a browser). The most recently mounted one wins.
// The handler returns false to let the next one, or the system, deal with it.
export const useBack = (handler) => {
  const latest = useRef(handler);
  useEffect(() => { latest.current = handler; });
  useEffect(() => {
    const onBack = () => latest.current() !== false;
    if (Platform.OS === 'web') {
      escapeHandlers.push(onBack);
      return () => { escapeHandlers.splice(escapeHandlers.indexOf(onBack), 1); };
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => subscription.remove();
  }, []);
};

// ---------- Animation ----------

const useOpenClose = (onClose) => {
  const progress = useRef(new Animated.Value(0)).current;
  const isClosing = useRef(false);
  const latest = useRef(onClose);
  useEffect(() => { latest.current = onClose; });

  const animate = useCallback((toValue, duration, done) => Animated.timing(progress, {
    toValue, duration, easing: toValue ? Easing.out(Easing.cubic) : Easing.in(Easing.quad), useNativeDriver: Platform.OS !== 'web',
  }).start(done), [progress]);

  useEffect(() => { animate(1, 240); }, [animate]);

  // Runs `then` once closed, for actions that open something else.
  const close = useCallback((then) => {
    if (isClosing.current) return;
    isClosing.current = true;
    Keyboard.dismiss();
    animate(0, 160, () => {
      latest.current();
      if (typeof then === 'function') then();
    });
  }, [animate]);

  useBack(() => { close(); });
  return { progress, close };
};

// ---------- Page ----------

// A full-screen page. footer: a node, or a function given `close`.
export const Page = ({ title, description, headerActions, toolbar, footer, onClose, children, scrollRef }) => {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { progress, close } = useOpenClose(onClose);
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [36, 0] });
  return (
    <CloseContext.Provider value={close}>
      <Animated.View
        role="dialog"
        accessibilityViewIsModal
        style={[styles.fill, { backgroundColor: c.bg, opacity: progress, transform: [{ translateY }] }]}
      >
        <View style={[styles.pageHeader, { paddingTop: insets.top + 6, borderColor: c.border, backgroundColor: c.card }]}>
          <View style={[styles.column, styles.headerRow]}>
            <IconButton icon="arrow-left" label="Back" size={21} color={c.ink} onPress={() => close()} />
            <View style={styles.headerText}>
              <Text variant="heading" numberOfLines={1} accessibilityRole="header">{title}</Text>
              {!!description && <Text variant="small" color={c.muted} numberOfLines={1}>{description}</Text>}
            </View>
            {headerActions}
          </View>
          {toolbar && <View style={[styles.column, styles.toolbar]}>{toolbar}</View>}
        </View>
        <ScrollView
          ref={scrollRef}
          style={styles.fill}
          contentContainerStyle={[styles.pageBody, !footer && { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.column}>{children}</View>
        </ScrollView>
        {footer && (
          <View style={[styles.pageFooter, { borderColor: c.border, backgroundColor: c.card, paddingBottom: insets.bottom + 10 }]}>
            <View style={[styles.column, styles.footerRow]}>{typeof footer === 'function' ? footer(close) : footer}</View>
          </View>
        )}
      </Animated.View>
    </CloseContext.Provider>
  );
};

// ---------- Sheet ----------

// A panel that slides up from the bottom. Drag its handle down, tap outside or go back to close it.
export const Sheet = ({ title, description, footer, onClose, children }) => {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { progress, close } = useOpenClose(onClose);
  const drag = useRef(new Animated.Value(0)).current;

  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => g.dy > 4,
    onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
    onPanResponderRelease: (_, g) => {
      if (g.dy > 90 || g.vy > 0.8) close();
      else Animated.spring(drag, { toValue: 0, useNativeDriver: false, bounciness: 0 }).start();
    },
    onPanResponderTerminate: () => drag.setValue(0),
  }), [close, drag]);

  return (
    <CloseContext.Provider value={close}>
      <View style={styles.sheetArea}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.backdrop, opacity: progress }]}>
          <Pressable style={styles.fill} onPress={() => close()} accessibilityRole="button" accessibilityLabel="Close" />
        </Animated.View>
        <Animated.View
          role="dialog"
          accessibilityViewIsModal
          style={[styles.sheetMove, {
            maxHeight: '90%',
            transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [height * 0.5, 0] }) }],
          }]}
        >
          <Animated.View style={[styles.sheet, { backgroundColor: c.card, paddingBottom: insets.bottom + 16, transform: [{ translateY: drag }] }]}>
            <View {...pan.panHandlers} style={styles.grip}>
              <View style={[styles.handle, { backgroundColor: c.border }]} />
              {!!title && <Text variant="heading" accessibilityRole="header" style={styles.sheetTitle}>{title}</Text>}
              {!!description && <Text variant="small" color={c.muted} numberOfLines={2}>{description}</Text>}
            </View>
            <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
            {footer && <View style={styles.sheetFooter}>{typeof footer === 'function' ? footer(close) : footer}</View>}
          </Animated.View>
        </Animated.View>
      </View>
    </CloseContext.Provider>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  pageHeader: { borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: 8, paddingBottom: 8 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 46 },
  headerText: { flex: 1, minWidth: 0 },
  toolbar: { paddingHorizontal: 8, paddingTop: 8, paddingBottom: 4 },
  pageBody: { padding: 16, paddingBottom: 24 },
  pageFooter: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingTop: 10 },
  footerRow: { flexDirection: 'row', gap: 8 },
  sheetArea: { flex: 1, justifyContent: 'flex-end' },
  sheetMove: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  sheet: { flexShrink: 1, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  grip: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12 },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  sheetTitle: { fontSize: 18, lineHeight: 24 },
  sheetScroll: { flexGrow: 0, flexShrink: 1 },
  sheetBody: { paddingHorizontal: 20, paddingBottom: 4 },
  sheetFooter: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 16 },
});
