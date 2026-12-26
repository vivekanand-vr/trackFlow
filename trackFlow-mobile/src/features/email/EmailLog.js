import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { formatDate, toLocalISO } from '../../utils/jobs';
import { ConfirmSheet } from '../../ui/bits';
import { IconButton } from '../../ui/Button';
import { Layer } from '../../ui/Layer';
import Text from '../../ui/Text';
import { useTheme } from '../../ui/theme';
import { unlogEmail } from '../jobs/jobActions';

const describe = (entry) =>
  `${entry.recipient === 'referral' ? 'Referral' : 'Recruiter'} ${entry.type === 'followup' ? 'follow-up' : 'application'}`;

// The emails marked as sent for one application, newest first.
const EmailLog = ({ job }) => {
  const { c } = useTheme();
  const [toRemove, setToRemove] = useState(null);
  return (
    <View>
      {[...job.emailLog].reverse().map((entry, index) => (
        <View key={entry.id} style={[styles.entry, index > 0 && { borderTopWidth: 1, borderColor: c.hairline }]}>
          <View style={styles.text}>
            <Text variant="small" weight={600}>
              {describe(entry)}<Text inherit color={c.muted}> · {formatDate(toLocalISO(entry.sentAt))}</Text>
            </Text>
            <Text variant="caption" color={c.muted}>
              {[entry.to && `To ${entry.to}`, `${entry.pitchName} profile`, entry.resumeName || 'No resume'].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <IconButton icon="trash-2" size={16} label="Remove from log" onPress={() => setToRemove(entry)} />
        </View>
      ))}
      {toRemove && (
        <Layer>
          <ConfirmSheet
            title="Remove from sent emails?"
            actions={[{ label: 'Remove', variant: 'danger', onPress: () => unlogEmail(job.id, toRemove.id) }]}
            onClose={() => setToRemove(null)}
          >
            {`The ${describe(toRemove).toLowerCase()} email from ${formatDate(toLocalISO(toRemove.sentAt))} will be removed from this log. Its follow-up reminder may come back.`}
          </ConfirmSheet>
        </Layer>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  entry: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, marginRight: -8 },
  text: { flex: 1, minWidth: 0, gap: 1 },
});

export default EmailLog;
