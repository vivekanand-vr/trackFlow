import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { jobsStore, JOB_STATUSES } from '../utils/jobs';
import { ctcBreakdown, statusBreakdown } from '../utils/insights';
import { useStore } from '../utils/storage';
import { Card, EmptyState } from '../ui/bits';
import Screen from '../ui/Screen';
import Text from '../ui/Text';
import { useTheme } from '../ui/theme';

const SIZE = 184;
const OUTER = SIZE / 2;
const INNER = OUTER * 0.7;
const GAP = 2; // between slices, in pixels

const point = (radius, angle) => `${OUTER + radius * Math.sin(angle)} ${OUTER - radius * Math.cos(angle)}`;

// One ring slice between two angles, in radians clockwise from the top.
const slicePath = (from, to) => {
  const large = to - from > Math.PI ? 1 : 0;
  return `M ${point(OUTER, from)} A ${OUTER} ${OUTER} 0 ${large} 1 ${point(OUTER, to)} L ${point(INNER, to)} A ${INNER} ${INNER} 0 ${large} 0 ${point(INNER, from)} Z`;
};

const Donut = ({ data, total, selected, onSelect }) => {
  const { c, statusTone } = useTheme();
  const gap = data.length > 1 ? GAP / OUTER : 0;
  let angle = 0;
  const slices = data.map(entry => {
    const from = angle;
    angle += (entry.value / total) * Math.PI * 2;
    // A full circle can't be drawn as a single arc.
    return { ...entry, path: slicePath(from + gap / 2, Math.min(angle - gap / 2, from + Math.PI * 1.9999)) };
  });
  const focus = data.find(entry => entry.status === selected);
  return (
    <View style={styles.donut}>
      <Svg width={SIZE} height={SIZE} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {slices.map(({ status, path }) => (
          <Path
            key={status}
            d={path}
            fill={statusTone(status).solid}
            opacity={focus && focus.status !== status ? 0.25 : 1}
            onPress={() => onSelect(status)}
          />
        ))}
      </Svg>
      <View style={styles.donutCentre}>
        <Text variant="title" style={styles.total}>{focus ? focus.value : total}</Text>
        <Text variant="caption" color={c.muted}>{focus ? focus.name : total === 1 ? 'application' : 'applications'}</Text>
      </View>
    </View>
  );
};

const StatusChart = ({ jobs }) => {
  const { c, statusTone } = useTheme();
  const [selected, setSelected] = useState(null);
  const data = statusBreakdown(jobs, JOB_STATUSES);
  const toggle = (status) => setSelected(prev => (prev === status ? null : status));
  return (
    <Card style={styles.card}>
      <Text variant="heading" accessibilityRole="header">By status</Text>
      <Donut data={data} total={jobs.length} selected={selected} onSelect={toggle} />
      <View>
        {data.map(({ status, name, value }) => (
          <Pressable
            key={status}
            onPress={() => toggle(status)}
            accessibilityRole="button"
            accessibilityState={{ selected: selected === status }}
            style={[styles.legendRow, selected === status && { backgroundColor: c.sunken }]}
          >
            <View style={[styles.dot, { backgroundColor: statusTone(status).solid }]} />
            <Text variant="small" weight={500} color={c.body} style={styles.flex}>{name}</Text>
            <Text variant="small" tabular color={c.muted}>{Math.round((value / jobs.length) * 100)}%</Text>
            <Text variant="small" weight={700} tabular style={styles.count}>{value}</Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );
};

const CtcChart = ({ jobs }) => {
  const { c } = useTheme();
  const { ranges, unlisted } = ctcBreakdown(jobs);
  const max = Math.max(1, ...ranges.map(range => range.value));
  return (
    <Card style={styles.card}>
      <View>
        <Text variant="heading" accessibilityRole="header">By CTC</Text>
        <Text variant="small" color={c.muted}>Lakhs per annum{unlisted ? ` · ${unlisted} not listed` : ''}</Text>
      </View>
      <View style={[styles.plot, { borderColor: c.border }]}>
        {ranges.map(({ name, value }) => (
          <View key={name} accessible accessibilityLabel={`${name} LPA: ${value}`} style={styles.barSlot}>
            <Text variant="small" weight={700} tabular color={value ? c.ink : c.faint}>{value}</Text>
            <View style={[styles.bar, { height: `${(value / max) * 80}%`, backgroundColor: c.primary }]} />
          </View>
        ))}
      </View>
      <View style={styles.axis}>
        {ranges.map(({ name }) => <Text key={name} variant="caption" tabular color={c.muted} style={styles.axisLabel}>{name}</Text>)}
      </View>
    </Card>
  );
};

const InsightsScreen = () => {
  const { value: jobs } = useStore(jobsStore);
  return (
    <Screen title="Insights" description={jobs.length ? `Across ${jobs.length} application${jobs.length === 1 ? '' : 's'}` : undefined}>
      {jobs.length === 0 ? (
        <Card dashed><EmptyState icon="bar-chart-2" title="Nothing to show yet" message="Charts of your applications by status and CTC appear here once you've added some." /></Card>
      ) : (
        <View style={styles.charts}>
          <StatusChart jobs={jobs} />
          <CtcChart jobs={jobs} />
        </View>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  charts: { gap: 14 },
  card: { padding: 18, gap: 18 },
  donut: { alignSelf: 'center', width: SIZE, height: SIZE },
  donutCentre: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
  total: { fontSize: 32, lineHeight: 38 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 38, paddingHorizontal: 10, marginHorizontal: -10, borderRadius: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  count: { minWidth: 26, textAlign: 'right' },
  plot: { height: 170, flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1 },
  barSlot: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 5 },
  bar: { width: 40, borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  axis: { flexDirection: 'row', marginTop: -10 },
  axisLabel: { flex: 1, textAlign: 'center' },
});

export default InsightsScreen;
