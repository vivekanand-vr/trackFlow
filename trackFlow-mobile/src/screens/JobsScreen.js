import { useCallback, useImperativeHandle, useState } from 'react';
import { FlatList, Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isAwaiting, jobsStore, matchesQuery, needsFollowUp, JOB_STATUSES } from '../utils/jobs';
import { sortJobsByCtcAsc, sortJobsByCtcDes, sortJobsByDateAsc, sortJobsByDateDes } from '../utils/sort';
import { readItem, useStore, writeItem } from '../utils/storage';
import { Card, EmptyState, Segmented } from '../ui/bits';
import Button from '../ui/Button';
import { Input, OptionSheet } from '../ui/Field';
import Icon from '../ui/Icon';
import { Layer } from '../ui/Layer';
import Text from '../ui/Text';
import { useTheme } from '../ui/theme';
import { plural } from '../features/backup';
import EmailDrafter from '../features/email/EmailDrafter';
import CalendarSheet from '../features/jobs/CalendarSheet';
import { changeStatus } from '../features/jobs/jobActions';
import JobBoard from '../features/jobs/JobBoard';
import JobCard from '../features/jobs/JobCard';
import JobDetails from '../features/jobs/JobDetails';
import JobForm from '../features/jobs/JobForm';
import ReminderSettings from '../features/ReminderSettings';

const VIEW_KEY = 'viewMode';
const SORT_KEY = 'sortBy';

const SORTERS = {
  newest: { label: 'Newest', sort: sortJobsByDateDes },
  oldest: { label: 'Oldest', sort: sortJobsByDateAsc },
  ctcHigh: { label: 'CTC: high to low', sort: sortJobsByCtcDes },
  ctcLow: { label: 'CTC: low to high', sort: sortJobsByCtcAsc },
};
const SORT_OPTIONS = Object.entries(SORTERS).map(([value, { label }]) => ({ value, label }));

// The list is saved as 'table', its name in the web app.
const VIEW_OPTIONS = [
  { value: 'table', icon: 'list', accessibilityLabel: 'List view' },
  { value: 'board', icon: 'columns', accessibilityLabel: 'Board view' },
];

// Keeps a choice between launches.
const useSaved = (key, initial, isValid) => {
  const [value, setValue] = useState(() => {
    const saved = readItem(key);
    return isValid(saved) ? saved : initial;
  });
  const save = useCallback((next) => {
    setValue(next);
    writeItem(key, next);
  }, [key]);
  return [value, save];
};

const Stat = ({ label, value, color }) => {
  const { c } = useTheme();
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.stat}>
      <Text weight={700} tabular color={color} style={styles.statValue}>{value}</Text>
      <Text variant="caption" color={c.muted} numberOfLines={1}>{label}</Text>
    </View>
  );
};

// Where every application stands, as one bar in the status colours.
const PipelineBar = ({ jobs }) => {
  const { c, statusTone } = useTheme();
  return (
    <View style={[styles.pipeline, jobs.length === 0 && { backgroundColor: c.sunken }]} accessible={false} importantForAccessibility="no-hide-descendants">
      {['', ...JOB_STATUSES].map(status => {
        const count = jobs.filter(job => (job.status || '') === status).length;
        return count > 0 && <View key={status} style={{ flex: count, backgroundColor: statusTone(status).solid }} />;
      })}
    </View>
  );
};

const Summary = ({ jobs, followUpCount, compact }) => {
  const { c, tone } = useTheme();
  // Saved jobs aren't applications yet.
  const applied = jobs.filter(job => job.status !== 'Saved');
  const total = applied.length;
  const stats = (
    <>
      <Stat label="Active" value={jobs.filter(isAwaiting).length} />
      <Stat label="Interviews" value={jobs.filter(job => ['Scheduled', 'Interviewing'].includes(job.status)).length} color={tone('amber').strong} />
      <Stat label="Offers" value={jobs.filter(job => job.status === 'Offered').length} color={tone('emerald').strong} />
      <Stat label="Follow-ups" value={followUpCount} color={followUpCount ? tone('orange').strong : c.ink} />
    </>
  );
  if (compact) return <View style={styles.compactSummary}><Stat label="Total" value={total} />{stats}</View>;
  return (
    <Card style={styles.summary}>
      <View style={styles.headline} accessible accessibilityLabel={plural(total, 'application')}>
        <Text variant="display" tabular>{total}</Text>
        <Text color={c.muted} style={styles.headlineLabel}>{total === 1 ? 'application' : 'applications'}</Text>
      </View>
      <PipelineBar jobs={applied} />
      <View style={styles.stats}>{stats}</View>
    </Card>
  );
};

const FilterChip = ({ icon, dot, label, active, onPress, accessibilityLabel, chevron, badge }) => {
  const { c, tone } = useTheme();
  const fg = active ? c.onPrimary : c.body;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
      hitSlop={{ top: 6, bottom: 6 }}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: active ? c.primary : c.card, borderColor: active ? c.primary : c.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      {dot ? <View style={[styles.chipDot, { backgroundColor: dot }]} /> : icon && <Icon name={icon} size={14} color={fg} />}
      <Text variant="small" weight={600} color={fg}>{label}</Text>
      {badge !== undefined && (
        <Text variant="small" weight={700} tabular color={active ? c.onPrimary : tone('orange').strong}>{badge}</Text>
      )}
      {chevron && <Icon name="chevron-down" size={14} color={active ? c.onPrimary : c.faint} />}
    </Pressable>
  );
};

// ref: { openJob(id), showFollowUps() }
const JobsScreen = ({ ref }) => {
  const { c, statusTone } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { value: jobs } = useStore(jobsStore);

  const [view, setView] = useSaved(VIEW_KEY, 'table', v => v === 'table' || v === 'board');
  const [sortBy, setSortBy] = useSaved(SORT_KEY, 'newest', v => Boolean(SORTERS[v]));
  const [statusFilter, setStatusFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [followUpOnly, setFollowUpOnly] = useState(false);
  const [menu, setMenu] = useState(null); // 'status' | 'sort'

  // What's open on top. Each keeps the job it was opened with; `current` finds its latest version.
  const [form, setForm] = useState(null); // { job } or { job: null } for a new one
  const [detailsJob, setDetailsJob] = useState(null);
  const [emailJob, setEmailJob] = useState(null);
  const [calendarJob, setCalendarJob] = useState(null);
  const [moveJob, setMoveJob] = useState(null);
  const current = (job) => jobs.find(j => j.id === job.id) || job;

  const openNew = () => setForm({ job: null });
  const openEdit = useCallback((job) => setForm({ job }), []);

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('All');
    setFollowUpOnly(false);
  };

  useImperativeHandle(ref, () => ({
    openJob: (id) => {
      const job = jobsStore.getSnapshot().value.find(j => j.id === id);
      if (job) setDetailsJob(job);
    },
    showFollowUps: () => {
      clearFilters();
      setFollowUpOnly(true);
    },
  }), []);

  const search = query.trim();
  const followUpCount = jobs.filter(job => needsFollowUp(job)).length;
  const hasFilters = search !== '' || statusFilter !== 'All' || followUpOnly;
  const visibleJobs = SORTERS[sortBy].sort(jobs.filter(job =>
    (statusFilter === 'All' || job.status === statusFilter)
    && (!followUpOnly || needsFollowUp(job))
    && matchesQuery(job, query)
  ));

  const statusOptions = JOB_STATUSES.map(status => ({ value: status, label: status, color: statusTone(status).solid }));
  const isBoard = view === 'board';
  const columns = Math.max(1, Math.min(3, Math.floor((width - 16) / 360)));
  const cardActions = { onOpen: setDetailsJob, onEmail: setEmailJob, onCalendar: setCalendarJob, onEdit: openEdit };

  const toolbar = (
    <View style={styles.toolbar}>
      <View style={styles.searchRow}>
        <View style={styles.flex}>
          <Input value={query} onChange={setQuery} label="Search applications" placeholder="Company, role, skill…" returnKeyType="search" autoCorrect={false} style={styles.search} />
          <View style={styles.searchIcon}><Icon name="search" size={17} color={c.faint} /></View>
          {query !== '' && (
            <Pressable onPress={() => setQuery('')} hitSlop={6} accessibilityRole="button" accessibilityLabel="Clear search" style={styles.searchClear}>
              <Icon name="x" size={17} color={c.muted} />
            </Pressable>
          )}
        </View>
        <Segmented label="View" options={VIEW_OPTIONS} value={view} onChange={setView} style={styles.viewToggle} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.chipScroll} contentContainerStyle={styles.chips}>
        <FilterChip
          icon="filter"
          dot={statusFilter !== 'All' ? statusTone(statusFilter).solid : undefined}
          label={statusFilter === 'All' ? 'Status' : statusFilter}
          active={statusFilter !== 'All'}
          chevron
          accessibilityLabel={`Status: ${statusFilter}`}
          onPress={() => setMenu('status')}
        />
        <FilterChip icon="arrow-down" label={SORTERS[sortBy].label} active={sortBy !== 'newest'} chevron accessibilityLabel={`Sort: ${SORTERS[sortBy].label}`} onPress={() => setMenu('sort')} />
        {(followUpCount > 0 || followUpOnly) && (
          <FilterChip icon="clock" label="Follow-ups" badge={followUpCount} active={followUpOnly} accessibilityLabel={`Follow-ups due: ${followUpCount}`} onPress={() => setFollowUpOnly(f => !f)} />
        )}
        {hasFilters && <FilterChip icon="x" label="Clear" onPress={clearFilters} accessibilityLabel="Clear search and filters" />}
      </ScrollView>
      {hasFilters && (
        <Text variant="small" color={c.muted} accessibilityLiveRegion="polite">
          {visibleJobs.length === 0 ? 'No applications match' : `Showing ${visibleJobs.length} of ${jobs.length}`}
          {search !== '' && <>{visibleJobs.length === 0 ? ' ' : ' for '}<Text inherit weight={600}>“{search}”</Text></>}
        </Text>
      )}
    </View>
  );

  const header = (
    <View style={styles.header}>
      <View style={[styles.logo, { backgroundColor: c.primary }]}>
        <Image source={require('../../assets/mark.png')} style={[styles.logoMark, { tintColor: c.onPrimary }]} tintColor={c.onPrimary} accessibilityIgnoresInvertColors />
      </View>
      <View style={styles.flex}>
        <Text variant="heading" accessibilityRole="header" style={styles.brand}>TrackFlow</Text>
        <Text variant="caption" color={c.muted}>Streamline your job search</Text>
      </View>
      <ReminderSettings />
      {jobs.length > 0 && <Button variant="primary" size="sm" icon="plus" label="Add" accessibilityLabel="Add application" onPress={openNew} style={styles.add} />}
    </View>
  );

  return (
    <View style={[styles.flex, { paddingTop: insets.top }]}>
      {header}
      {jobs.length === 0 && (
        <ScrollView contentContainerStyle={styles.emptyScreen}>
          <Card dashed style={styles.firstCard}>
            <EmptyState
              icon="briefcase"
              title="No applications yet"
              message="Add the roles you've applied for to track stages, follow-ups and recruiter emails in one place."
            >
              <Button variant="primary" icon="plus" label="Add your first application" onPress={openNew} />
            </EmptyState>
          </Card>
        </ScrollView>
      )}

      {jobs.length > 0 && isBoard && (
        <>
          <View style={styles.boardTop}>
            <Summary jobs={jobs} followUpCount={followUpCount} compact />
            {toolbar}
          </View>
          <JobBoard jobs={visibleJobs} bottomSpace={12} {...cardActions} onMove={setMoveJob} />
        </>
      )}

      {jobs.length > 0 && !isBoard && (
        <FlatList
          key={columns}
          data={visibleJobs}
          numColumns={columns}
          keyExtractor={job => job.id}
          columnWrapperStyle={columns > 1 ? styles.cardRow : undefined}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          renderItem={({ item }) => <JobCard job={item} {...cardActions} style={columns > 1 && { flex: 1, maxWidth: `${100 / columns}%` }} />}
          ListHeaderComponent={(
            <View style={styles.listTop}>
              <Summary jobs={jobs} followUpCount={followUpCount} />
              {toolbar}
            </View>
          )}
          ListEmptyComponent={(
            <Card>
              <EmptyState
                icon="search"
                title="No matching applications"
                message={search ? `Nothing matches "${search}" with the current filters.` : 'Nothing matches the current filters.'}
              >
                <Button size="sm" label="Clear search and filters" onPress={clearFilters} />
              </EmptyState>
            </Card>
          )}
        />
      )}

      {menu === 'status' && (
        <Layer>
          <OptionSheet title="Filter by status" options={[{ value: 'All', label: 'All' }, ...statusOptions]} value={statusFilter} onPick={setStatusFilter} onClose={() => setMenu(null)} />
        </Layer>
      )}
      {menu === 'sort' && (
        <Layer>
          <OptionSheet title="Sort by" options={SORT_OPTIONS} value={sortBy} onPick={setSortBy} onClose={() => setMenu(null)} />
        </Layer>
      )}
      {detailsJob && (
        // The key brings a job opened from a notification to the front.
        <Layer key={detailsJob.id}>
          <JobDetails
            job={current(detailsJob)}
            onClose={() => setDetailsJob(null)}
            onEdit={openEdit}
            onEmail={setEmailJob}
            onCalendar={setCalendarJob}
            onMove={setMoveJob}
          />
        </Layer>
      )}
      {calendarJob && (
        <Layer><CalendarSheet job={current(calendarJob)} onClose={() => setCalendarJob(null)} onEdit={openEdit} /></Layer>
      )}
      {emailJob && (
        <Layer><EmailDrafter job={current(emailJob)} onClose={() => setEmailJob(null)} /></Layer>
      )}
      {form && (
        <Layer><JobForm job={form.job && current(form.job)} onClose={() => setForm(null)} /></Layer>
      )}
      {moveJob && (
        <Layer>
          <OptionSheet
            title="Move to"
            description={`${moveJob.position} at ${moveJob.company}`}
            options={current(moveJob).status ? statusOptions : [{ value: '', label: 'No status', color: statusTone('').solid }, ...statusOptions]}
            value={current(moveJob).status}
            onPick={(status) => changeStatus(moveJob, status)}
            onClose={() => setMoveJob(null)}
          />
        </Layer>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, width: '100%', maxWidth: 1180, alignSelf: 'center' },
  add: { height: 40, paddingHorizontal: 15, borderRadius: 12 },
  logo: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  logoMark: { width: 34, height: 34 },
  brand: { lineHeight: 20 },
  emptyScreen: { padding: 16, paddingTop: 4, width: '100%', maxWidth: 720, alignSelf: 'center' },
  firstCard: { paddingVertical: 36 },
  list: { paddingHorizontal: 16, paddingTop: 2, paddingBottom: 28, gap: 12, width: '100%', maxWidth: 1180, alignSelf: 'center' },
  listTop: { gap: 16, paddingBottom: 4 },
  cardRow: { gap: 12 },
  boardTop: { gap: 14, paddingTop: 2, paddingHorizontal: 16, paddingBottom: 12 },
  summary: { padding: 18, gap: 14 },
  headline: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  headlineLabel: { fontSize: 16 },
  pipeline: { flexDirection: 'row', height: 8, borderRadius: 4, gap: 2, overflow: 'hidden' },
  stats: { flexDirection: 'row' },
  compactSummary: { flexDirection: 'row' },
  stat: { flex: 1, minWidth: 0 },
  statValue: { fontSize: 19, lineHeight: 25, letterSpacing: -0.4 },
  toolbar: { gap: 10 },
  searchRow: { flexDirection: 'row', gap: 8 },
  search: { paddingLeft: 39, paddingRight: 38 },
  searchIcon: { position: 'absolute', left: 13, top: 0, bottom: 0, justifyContent: 'center', pointerEvents: 'none' },
  searchClear: { position: 'absolute', right: 4, top: 0, bottom: 0, width: 36, alignItems: 'center', justifyContent: 'center' },
  viewToggle: { height: 46, alignItems: 'center', borderRadius: 13, paddingHorizontal: 5 },
  chipScroll: { marginHorizontal: -16, flexGrow: 0 },
  chips: { paddingHorizontal: 16, gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1 },
  chipDot: { width: 8, height: 8, borderRadius: 4 },
});

export default JobsScreen;
