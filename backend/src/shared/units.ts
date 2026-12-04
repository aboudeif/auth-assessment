const MS_PER_SECOND = 1_000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const BYTES_PER_KILOBYTE = 1_024;

export const secondsToMs = (seconds: number): number => seconds * MS_PER_SECOND;
export const minutesToMs = (minutes: number): number => secondsToMs(minutes * SECONDS_PER_MINUTE);
export const hoursToMs = (hours: number): number => minutesToMs(hours * MINUTES_PER_HOUR);
export const daysToMs = (days: number): number => hoursToMs(days * HOURS_PER_DAY);
export const kilobytesToBytes = (kilobytes: number): number => kilobytes * BYTES_PER_KILOBYTE;
