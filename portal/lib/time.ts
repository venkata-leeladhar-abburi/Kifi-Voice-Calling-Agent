// All dates and times are shown in India time, whatever the laptop's time zone is.
import { formatInTimeZone } from "date-fns-tz";

export const TZ = "Asia/Kolkata";

/** Today's date in IST as YYYY-MM-DD (matches the database's appt_date). */
export function todayIST(now: Date = new Date()): string {
  return formatInTimeZone(now, TZ, "yyyy-MM-dd");
}

/** "Sat, 28 Nov" */
export function formatDayIST(date: Date): string {
  return formatInTimeZone(date, TZ, "EEE, d MMM");
}

/** "4:05 PM" */
export function formatTimeIST(date: Date): string {
  return formatInTimeZone(date, TZ, "h:mm a");
}

/** "Saturday, 28 November 2026" */
export function formatLongDateIST(date: Date): string {
  return formatInTimeZone(date, TZ, "EEEE, d MMMM yyyy");
}

/** Morning / afternoon / evening greeting by IST hour. */
export function greetingIST(now: Date = new Date()): string {
  const hour = Number(formatInTimeZone(now, TZ, "H"));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** "14:30:00" → "2:30 PM" */
export function formatClock(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** Add days to a YYYY-MM-DD date (calendar math, no time zone surprises). */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** YYYY-MM-DD → a Date at noon IST, safe to format in IST. */
export function dateAtNoonIST(date: string): Date {
  return new Date(`${date}T12:00:00+05:30`);
}

/** Minutes since midnight, IST. */
export function nowMinutesIST(now: Date = new Date()): number {
  const [h, m] = formatInTimeZone(now, TZ, "H:m").split(":").map(Number);
  return h * 60 + m;
}

/** "28 Nov, 3:14 PM" for timestamps */
export function formatStampIST(iso: string): string {
  return formatInTimeZone(new Date(iso), TZ, "d MMM, h:mm a");
}
