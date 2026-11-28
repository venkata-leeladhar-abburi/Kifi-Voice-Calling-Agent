// One place that turns the Appointments page's URL filters into a database query.
// Used by the page (50 per page) and by the Excel export (all matching rows).
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { APPOINTMENT_COLUMNS, type Source, type Status } from "@/lib/appointments";
import { addDays, todayIST } from "@/lib/time";

export type ApptFilters = {
  from: string;
  to: string;
  dept: string | null;
  doctor: string | null;
  statuses: Status[];
  source: Source | null;
  q: string;
  page: number;
  /** true when a search is running and no dates were chosen: search all dates */
  allDates: boolean;
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES: Status[] = ["booked", "confirmed", "arrived", "in_consultation", "completed", "no_show", "cancelled", "rescheduled"];
const SOURCES: Source[] = ["voice_agent", "reception", "walk_in", "portal"];

type Raw = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseApptFilters(sp: Raw | URLSearchParams): ApptFilters {
  const get = (k: string) => (sp instanceof URLSearchParams ? sp.get(k) ?? "" : one(sp[k]));
  const today = todayIST();
  const q = get("q").trim().slice(0, 80);
  const fromRaw = get("from");
  const toRaw = get("to");
  const hasDates = DATE.test(fromRaw) || DATE.test(toRaw);
  let from = DATE.test(fromRaw) ? fromRaw : today;
  let to = DATE.test(toRaw) ? toRaw : addDays(today, 7);
  if (to < from) [from, to] = [to, from];
  return {
    from,
    to,
    dept: get("dept") || null,
    doctor: get("doctor") || null,
    statuses: get("status").split(",").filter((s): s is Status => STATUSES.includes(s as Status)),
    source: SOURCES.includes(get("source") as Source) ? (get("source") as Source) : null,
    q,
    page: Math.max(1, parseInt(get("page") || "1", 10) || 1),
    allDates: q !== "" && !hasDates,
  };
}

/** Applies filters to a v_appointments select. The search box understands booking codes, phone numbers and names. */
export function appointmentsQuery(supabase: SupabaseClient, f: ApptFilters, opts: { count?: boolean } = {}) {
  let query = supabase.from("v_appointments").select(APPOINTMENT_COLUMNS, opts.count ? { count: "exact" } : undefined);
  if (!f.allDates) query = query.gte("appt_date", f.from).lte("appt_date", f.to);
  if (f.dept) query = query.eq("department_code", f.dept);
  if (f.doctor) query = query.eq("doctor_id", f.doctor);
  if (f.statuses.length) query = query.in("status", f.statuses);
  if (f.source) query = query.eq("source", f.source);

  const q = f.q;
  if (q) {
    const digits = q.replace(/\D/g, "");
    const code = q.toUpperCase().replace(/\s/g, "");
    if (/^KF\d{4,6}$/.test(code) || /^\d{5}$/.test(code)) {
      query = query.eq("booking_code", code.startsWith("KF") ? code : `KF${code}`);
    } else if (digits.length >= 6 && digits.length === q.replace(/[\s+()-]/g, "").length) {
      query = query.ilike("phone", `%${digits.length > 10 ? digits.slice(-10) : digits}%`);
    } else {
      query = query.ilike("patient_name", `%${q.replace(/[%_,()]/g, " ").trim()}%`);
    }
  }
  return query.order("appt_date", { ascending: true }).order("start_time", { ascending: true });
}
