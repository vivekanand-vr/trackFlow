// Android's notifications. They are scheduled with the system, so they arrive with the app closed
// and without a connection.
import { useEffect } from 'react';
import { Linking } from 'react-native';
import * as Notifications from 'expo-notifications';

export const canNotify = true;
const CHANNEL = 'reminders';

// Also show them while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

// Android only asks for permission once a channel exists.
const ensureChannel = () => Notifications.setNotificationChannelAsync(CHANNEL, {
  name: 'Reminders',
  description: 'Interviews, other hiring stages and follow-ups',
  importance: Notifications.AndroidImportance.HIGH,
});

// { allowed, canAsk, exact }. exact: whether they arrive on the minute. From Android 14 that needs
// the user's approval; without it they can arrive late.
export const getAccess = async () => {
  const [{ granted, canAskAgain }, exact] = await Promise.all([
    Notifications.getPermissionsAsync(), Notifications.getExactAlarmPermissionsAsync(),
  ]);
  return { allowed: granted, canAsk: canAskAgain, exact: exact.granted };
};

export const requestAccess = async () => {
  await ensureChannel();
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  // After two refusals Android no longer shows its question, only its settings.
  if (!granted && canAskAgain) await Notifications.requestPermissionsAsync();
  else if (!granted) await Linking.openSettings();
  return getAccess();
};

export const requestExactTiming = async () => {
  await Notifications.requestExactAlarmPermissionsAsync();
  return getAccess();
};

const toRequest = (exact) => ({ kind, jobId, at, title, body }) => ({
  // Everything that matters is in the id, so a changed reminder is a different one.
  identifier: JSON.stringify([at, title, body, jobId, exact]),
  content: { title, body, data: { kind, jobId } },
  trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
});

// Stopping an app from Android's settings drops its alarms without a trace, so the first time
// after launch everything is scheduled again.
let isFirst = true;

const replaceAll = async (reminders, exact) => {
  const wanted = new Map(reminders.map(toRequest(exact)).map(request => [request.identifier, request]));
  const existing = (await Notifications.getAllScheduledNotificationsAsync()).map(request => request.identifier);
  if (wanted.size > 0) await ensureChannel();
  for (const id of existing) if (!wanted.has(id)) await Notifications.cancelScheduledNotificationAsync(id);
  for (const [id, request] of wanted) {
    if (isFirst || !existing.includes(id)) await Notifications.scheduleNotificationAsync(request);
  }
  isFirst = false;
};

// Make the scheduled reminders exactly these. Calls run one after another.
let queue = Promise.resolve();
export const scheduleReminders = (reminders, exact) => {
  queue = queue.then(() => replaceAll(reminders, exact)).catch(err => console.warn("Couldn't schedule reminders", err));
  return queue;
};

// Calls onOpen({ kind, jobId }) when a reminder is tapped, including the one that started the app.
export const useOpenedReminder = (onOpen) => {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!response) return;
    onOpen(response.notification.request.content.data);
    Notifications.clearLastNotificationResponse();
    // Only when a new one is tapped.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [response]);
};
