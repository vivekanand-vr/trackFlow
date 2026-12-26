import { StyleSheet, View } from 'react-native';
import { Card } from '../ui/bits';
import Icon from '../ui/Icon';
import Text from '../ui/Text';
import { useTheme } from '../ui/theme';

// One section of the Backup screen.
const BackupBlock = ({ icon, title, children, action }) => {
  const { c } = useTheme();
  return (
    <Card style={styles.block}>
      <View style={styles.head}>
        <View style={[styles.icon, { backgroundColor: c.sunken }]}><Icon name={icon} size={19} /></View>
        <View style={styles.flex}>
          <Text variant="heading" accessibilityRole="header">{title}</Text>
          <Text variant="small" color={c.muted} style={styles.text}>{children}</Text>
        </View>
      </View>
      {action}
    </Card>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  block: { padding: 18, gap: 18 },
  head: { flexDirection: 'row', gap: 14 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  text: { marginTop: 2 },
});

export default BackupBlock;
