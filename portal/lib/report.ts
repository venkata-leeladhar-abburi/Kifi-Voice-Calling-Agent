// Shapes returned by report_summary() (005_portal.sql) and helpers to fill gaps.
import { addDays, todayIST } from "@/lib/time";

export type ReportSummary = {
  total: number;
  by_ai: number;
  completed: number;
  no_shows: number;
  cancelled: number;
  calls: number;
  avg_call_sec: number;
  emergencies: number;
  per_day: { day: string; ai: number; reception: number; walk_in: number }[];
  by_department: { department: string; total: number; no_shows: number }[];
  by_hour: { hour: number; total: number }[];
  calls_by_outcome: { outcome: string; total: number }[];
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const MAX_RANGE_DAYS = 366;

export function parseRange(sp: { from?: string | null; to?: string | null }) {
  const today = todayIST();
  let from = sp.from && DATE.test(sp.from) ? sp.from : addDays(today, -29);
  let to = sp.to && DATE.test(sp.to) ? sp.to : today;
  if (to < from) [from, to] = [to, from];
  if (daysBetween(from, to) > MAX_RANGE_DAYS) from = addDays(to, -MAX_RANGE_DAYS);
  return { from, to };
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** One row per day in the range, zeros where nothing was booked, so lines don't skip days. */
export function fillDays(rows: ReportSummary["per_day"], from: string, to: string) {
  const map = new Map(rows.map((r) => [r.day, r]));
  const out: ReportSummary["per_day"] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(map.get(d) ?? { day: d, ai: 0, reception: 0, walk_in: 0 });
  return out;
}

export function hourLabel(h: number) {
  return `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "AM" : "PM"}`;
}

export function pct(part: number, whole: number) {
  return whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0;
}
