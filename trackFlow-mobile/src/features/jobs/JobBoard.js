import { FlatList, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { JOB_STATUSES } from '../../utils/jobs';
import Text from '../../ui/Text';
import { useTheme } from '../../ui/theme';
import JobCard from './JobCard';

const GAP = 12;

// One column per status. Swipe sideways between columns; each scrolls on its own.
// "Move to" (or a long press) on a card changes its status.
// Columns always show, so a search with no matches simply leaves every column empty.
const JobBoard = ({ jobs, bottomSpace, ...actions }) => {
  const { c, statusTone } = useTheme();
  const { width } = useWindowDimensions();
  const columnWidth = Math.min(width * 0.84, 320);
  // Only show the "No status" column when some job actually has no status.
  const columns = jobs.some(job => !job.status) ? ['', ...JOB_STATUSES] : JOB_STATUSES;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={columnWidth + GAP}
      decelerationRate="fast"
      style={styles.flex}
      contentContainerStyle={[styles.board, { paddingBottom: bottomSpace }]}
    >
      {columns.map(status => {
        const columnJobs = jobs.filter(job => (job.status || '') === status);
        const name = status || 'No status';
        return (
          <View key={name} accessibilityLabel={`${name} column`} style={[styles.column, { width: columnWidth, backgroundColor: c.sunken }]}>
            <View style={styles.header}>
              <View style={[styles.dot, { backgroundColor: statusTone(status).solid }]} />
              <Text weight={600} accessibilityRole="header" style={styles.flex}>{name}</Text>
              <Text variant="small" weight={600} tabular color={c.muted}>{columnJobs.length}</Text>
            </View>
            <FlatList
              data={columnJobs}
              keyExtractor={job => job.id}
              style={styles.flex}
              contentContainerStyle={styles.cards}
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
              renderItem={({ item }) => <JobCard job={item} {...actions} />}
              ListEmptyComponent={(
                <View style={[styles.empty, { borderColor: c.border }]}>
                  <Text variant="small" color={c.faint}>No applications</Text>
                </View>
              )}
            />
          </View>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  board: { paddingHorizontal: 16, gap: GAP },
  column: { borderRadius: 20, padding: 8, paddingBottom: 0, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 8, height: 38 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  cards: { gap: 8, paddingBottom: 8, paddingTop: 2 },
  empty: { height: 96, borderWidth: 1, borderStyle: 'dashed', borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});

export default JobBoard;
