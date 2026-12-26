// Reminders need the app to be installed; in a browser there is nothing to deliver them.
export const canNotify = false;
export const getAccess = async () => ({ allowed: false, canAsk: false, exact: false });
export const requestAccess = getAccess;
export const requestExactTiming = getAccess;
export const scheduleReminders = async () => {};
export const useOpenedReminder = () => {};
