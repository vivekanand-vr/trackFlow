import { useState } from 'react';
import { FiCalendar, FiClock, FiDownload, FiEdit2, FiChevronDown } from 'react-icons/fi';
import Modal from '../design/Modal';
import Button from '../design/Button';
import CalendarLinks from '../CalendarLinks';
import EmptyState from '../EmptyState';
import { getJobEvents, STAGE_LABELS, formatStageWhen, downloadIcs, slugify } from '../../utils/calendar';

const Pill = ({ tone, children }) => {
  const tones = {
    upcoming: 'bg-violet-50 text-violet-700 ring-violet-600/20',
    past: 'bg-zinc-100 text-zinc-500 ring-zinc-500/20',
    due: 'bg-orange-50 text-orange-700 ring-orange-600/20',
  };
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone]}`}>{children}</span>;
};

// Lists every calendar-worthy event for one application and lets you add each one,
// or all upcoming ones at once, to Google Calendar, Outlook or any app that opens .ics files.
const CalendarModal = ({ job, onClose, onEdit }) => {
  const items = getJobEvents(job);
  const upcomingItems = items.filter(item => item.upcoming);
  // Past stages, most recent first. Hidden by default when something is coming up.
  const pastItems = items.filter(item => !item.upcoming).reverse();
  const [showPast, setShowPast] = useState(upcomingItems.length === 0);
  const upcoming = upcomingItems.map(item => item.event);
  const hasUntimed = items.some(item => item.kind === 'stage' && !item.stage.time);

  const renderItem = (item) => {
    const isStage = item.kind === 'stage';
    const Icon = isStage ? FiCalendar : FiClock;
    return (
      <li key={item.event.uid} className={`flex gap-3 py-3.5 first:pt-0 last:pb-0 ${item.upcoming ? '' : 'opacity-70'}`}>
        <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isStage ? 'bg-zinc-100 text-zinc-700' : 'bg-orange-50 text-orange-600'}`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-sm font-medium text-zinc-900">
              {isStage ? STAGE_LABELS[item.stage.type] || 'Hiring stage' : 'Follow-up reminder'}
            </p>
            {isStage
              ? <Pill tone={item.upcoming ? 'upcoming' : 'past'}>{item.upcoming ? 'Upcoming' : 'Past'}</Pill>
              : item.due && <Pill tone="due">Due now</Pill>}
          </div>
          <p className="text-xs text-zinc-500">
            {isStage
              ? `${formatStageWhen(item.stage)}${item.stage.time ? ' · 1 hour' : ' · All day'}`
              : `${formatStageWhen({ date: item.event.startDate })} · All day`}
          </p>
          <CalendarLinks event={item.event} compact />
        </div>
      </li>
    );
  };

  return (
    <Modal
      title="Add to calendar"
      description={`${job.position} at ${job.company}`}
      size="md"
      onClose={onClose}
      footer={
        <>
          {onEdit && (
            <Button onClick={() => { onClose(); onEdit(job); }} className="mr-auto">
              <FiEdit2 className="h-4 w-4" /> Edit stages
            </Button>
          )}
          {upcoming.length > 1 ? (
            <Button variant="primary" onClick={() => downloadIcs(upcoming, `${slugify(job.company)}-schedule`)}>
              <FiDownload className="h-4 w-4" /> All upcoming (.ics)
            </Button>
          ) : (
            <Button onClick={onClose}>Done</Button>
          )}
        </>
      }
    >
      {items.length === 0 ? (
        <EmptyState
          icon={FiCalendar}
          title="Nothing to schedule yet"
          message="Add a date (and optionally a time) to this application's hiring stages to put them on your calendar."
          className="py-10"
        />
      ) : (
        <>
          {upcomingItems.length > 0 && (
            <ul className="divide-y divide-zinc-100">{upcomingItems.map(renderItem)}</ul>
          )}
          {pastItems.length > 0 && (
            <div className={upcomingItems.length > 0 ? 'mt-4 border-t border-zinc-200 pt-3' : ''}>
              {upcomingItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowPast(v => !v)}
                  aria-expanded={showPast}
                  className="mb-1 inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                >
                  <FiChevronDown className={`h-4 w-4 transition-transform ${showPast ? 'rotate-180' : ''}`} />
                  {showPast ? 'Hide' : 'Show'} {pastItems.length} past {pastItems.length === 1 ? 'stage' : 'stages'}
                </button>
              )}
              {showPast && <ul className="divide-y divide-zinc-100">{pastItems.map(renderItem)}</ul>}
            </div>
          )}
          {hasUntimed && (
            <p className="mt-4 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-500">
              Stages without a time are added as all-day events. Add a time to a stage to create a 1-hour event with a reminder 30 minutes before.
            </p>
          )}
        </>
      )}
    </Modal>
  );
};

export default CalendarModal;
