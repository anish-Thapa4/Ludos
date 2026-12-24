// Durations are milliseconds. Only active fixtures in visible tabs are polled.
const minute = 60_000;
export const pollInterval = minute;
export const maxRetryDelay = 8 * minute;
export const refreshConcurrency = 3;
export const beforeKickoff = 15 * minute;
export const scheduledWindow = 180 * minute;
export const liveWindow = 360 * minute;

export const directoryTimeout = 12_000;
export const scheduleTimeout = 15_000;
export const liveTimeout = 30_000;
export const updaterTimeout = 15_000;
export const updaterAttempts = 3;
