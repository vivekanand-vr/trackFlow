import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme';
import Text from './Text';

// The frame of a tab. Takes the same props as Page, so a view can be shown as either.
const Screen = ({ title, description, headerActions, toolbar, footer, children }) => {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { paddingTop: insets.top }]}>
      <View style={[styles.column, styles.header]}>
        <View style={styles.titles}>
          <Text variant="title" accessibilityRole="header">{title}</Text>
          {!!description && <Text variant="small" color={c.muted}>{description}</Text>}
        </View>
        {headerActions}
      </View>
      {toolbar && <View style={[styles.column, styles.toolbar]}>{toolbar}</View>}
      <ScrollView style={styles.fill} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View style={styles.column}>{children}</View>
      </ScrollView>
      {footer && (
        <View style={[styles.footer, { borderColor: c.border, backgroundColor: c.card }]}>
          <View style={[styles.column, styles.footerRow]}>{footer}</View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12 },
  titles: { flex: 1, minWidth: 0, gap: 2 },
  toolbar: { paddingHorizontal: 16, paddingBottom: 12 },
  body: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 28 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingVertical: 10 },
  footerRow: { flexDirection: 'row', gap: 8 },
});

export default Screen;
