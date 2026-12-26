import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme';
import Icon from './Icon';
import Text from './Text';

const ToastContext = createContext(() => {});
const MessageContext = createContext(null);

// const toast = useToast(); toast('Copied')  or  toast(text, { error: true })
export const useToast = () => useContext(ToastContext);

export const ToastProvider = ({ children }) => {
  const [message, setMessage] = useState(null);
  const timer = useRef(null);
  const show = useCallback((text, { error = false } = {}) => {
    clearTimeout(timer.current);
    setMessage({ text, error });
    AccessibilityInfo.announceForAccessibility(text);
    timer.current = setTimeout(() => setMessage(null), error ? 6000 : 2400);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <ToastContext.Provider value={show}>
      <MessageContext.Provider value={message}>{children}</MessageContext.Provider>
    </ToastContext.Provider>
  );
};

// Where toasts are drawn.
export const ToastOutlet = () => {
  const message = useContext(MessageContext);
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  if (!message) return null;
  const { text, error } = message;
  return (
    <View style={[styles.area, { bottom: insets.bottom + 88 }]}>
      <View style={[styles.toast, { backgroundColor: error ? c.danger : c.toast }]}>
        <Icon name={error ? 'alert-circle' : 'check'} size={16} color={error ? c.onDanger : c.onToast} />
        <Text variant="small" weight={500} color={error ? c.onDanger : c.onToast} style={styles.text}>{text}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  area: { position: 'absolute', left: 16, right: 16, alignItems: 'center', pointerEvents: 'none' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: 14, paddingHorizontal: 15, paddingVertical: 12, maxWidth: 440, elevation: 6 },
  text: { flexShrink: 1 },
});
