import { StyleSheet, View } from 'react-native';
import { googleCalendarUrl, outlookCalendarUrl, buildIcs, slugify } from '../../utils/calendar';
import { isApp } from '../../platform/files';
import Button from '../../ui/Button';
import { useTheme } from '../../ui/theme';
import { useToast } from '../../ui/Toast';
import { useFiles } from '../files';
import { openLink } from '../links';

// Saves or opens an .ics file with the given events, for any calendar app.
export const useIcs = () => {
  const { deliver } = useFiles();
  return (events, name) => deliver(
    { name: `${name}.ics`, type: 'text/calendar', text: buildIcs(events) },
    { title: 'Add to calendar', openLabel: 'Open in calendar app' }
  );
};

// "Add to calendar" buttons for one event: Google, Outlook, and an .ics file for everything else.
const CalendarLinks = ({ event }) => {
  const { c, dark } = useTheme();
  const toast = useToast();
  const openIcs = useIcs();
  const go = async (url) => { if (!await openLink(url)) toast("Couldn't open the calendar.", { error: true }); };
  return (
    <View style={styles.row}>
      <Button size="sm" icon="mci:google" tint="#4285F4" label="Google" accessibilityLabel="Add to Google Calendar" onPress={() => go(googleCalendarUrl(event))} />
      <Button size="sm" icon="mci:microsoft-outlook" tint={dark ? '#4AA3E8' : '#0078D4'} label="Outlook" accessibilityLabel="Add to Outlook" onPress={() => go(outlookCalendarUrl(event))} />
      <Button
        size="sm"
        icon={isApp ? 'calendar' : 'mci:apple'}
        tint={c.ink}
        label={isApp ? 'Other' : '.ics'}
        accessibilityLabel="Calendar file for another calendar app"
        onPress={() => openIcs([event], slugify(event.title))}
      />
    </View>
  );
};

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 } });

export default CalendarLinks;
