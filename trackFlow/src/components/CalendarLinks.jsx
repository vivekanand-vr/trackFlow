import { SiGooglecalendar, SiApple } from 'react-icons/si';
import { PiMicrosoftOutlookLogoFill } from 'react-icons/pi';
import Button from './design/Button';
import { googleCalendarUrl, outlookCalendarUrl, downloadIcs, slugify } from '../utils/calendar';

// "Add to calendar" buttons for one event: Google, Outlook, and an .ics file for Apple Calendar and others.
const CalendarLinks = ({ event, compact = false }) => {
  const size = compact ? 'xs' : 'sm';
  return (
    <div className="flex flex-wrap gap-1.5">
      <Button as="a" size={size} href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer" title="Add to Google Calendar">
        <SiGooglecalendar className="h-3.5 w-3.5 text-[#4285F4]" /> Google
      </Button>
      <Button as="a" size={size} href={outlookCalendarUrl(event)} target="_blank" rel="noopener noreferrer" title="Add to Outlook">
        <PiMicrosoftOutlookLogoFill className="h-4 w-4 text-[#0078D4]" /> Outlook
      </Button>
      <Button size={size} onClick={() => downloadIcs([event], slugify(event.title))} title="Download an .ics file for Apple Calendar or any other calendar app">
        <SiApple className="h-3.5 w-3.5" /> Apple / .ics
      </Button>
    </div>
  );
};

export default CalendarLinks;
