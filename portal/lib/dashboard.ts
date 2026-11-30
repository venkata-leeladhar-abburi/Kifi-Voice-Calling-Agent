// Numbers for the Today dashboard. Pure helpers live here so the real page and the sample preview share them.
import type { Appointment, Source } from "@/lib/appointments";
import { minutesOf } from "@/lib/appointments";
import { formatClock } from "@/lib/time";

export type DoctorState = "on_duty" | "available" | "off_duty" | "on_leave";

export type DoctorToday = { id: string; name: string; specialty: string; state: DoctorState };

export type UpcomingVisit = { id: string; time: string; patient: string; detail: string };

export type DashboardData = {
  hospitalName: string;
  dateLabel: string;
  overview: { total: number; seen: number; completed: number; inClinic: number; missed: number; upcoming: number };
  doctors: DoctorToday[];
  upcoming: UpcomingVisit[];
  upcomingCount: number;
  asha: { share: number | null; days: { asha: number; staff: number }[] };
  opd: { start: string; end: string; percent: number; note: string } | null;
  activity: { calls: number; callsBooked: number; walkIns: number; newPatients: number };
  flow: { seen: number; upcoming: number; missed: number; slotsBooked: number | null };
  assistant: {
    callsToday: number;
    lastCall: { id: string; summary: string; outcome: string | null; at: string } | null;
  };
};

const SEEN = new Set(["arrived", "in_consultation", "completed"]);

export function overviewOf(rows: Appointment[]) {
  const live = rows.filter((a) => a.status !== "cancelled");
  return {
    total: live.length,
    seen: rows.filter((a) => SEEN.has(a.status)).length,
    completed: rows.filter((a) => a.status === "completed").length,
    inClinic: rows.filter((a) => a.status === "arrived" || a.status === "in_consultation").length,
    missed: rows.filter((a) => a.status === "no_show").length,
    upcoming: rows.filter((a) => a.status === "booked" || a.status === "confirmed").length,
  };
}

/** Booked or confirmed visits that have not started yet (or are inside the grace window), soonest first. */
export function upcomingOf(rows: Appointment[], nowMinutes: number, graceMinutes: number) {
  const list = rows
    .filter((a) => (a.status === "booked" || a.status === "confirmed") && minutesOf(a.start_time) + graceMinutes >= nowMinutes)
    .sort((a, b) => minutesOf(a.start_time) - minutesOf(b.start_time));
  return {
    count: list.length,
    items: list.slice(0, 5).map((a) => ({
      id: a.id,
      time: a.start_time.slice(0, 5),
      patient: a.patient_name,
      detail: `${a.visit_type === "new" ? "New visit" : "Follow-up"} · ${a.doctor_name}`,
    })),
  };
}

type Schedule = { doctor_id: string; start_time: string; end_time: string };

export function doctorsToday(input: {
  doctors: { id: string; full_name: string; designation: string | null; department_code: string }[];
  departments: Map<string, string>;
  schedules: Schedule[];
  onLeave: Set<string>;
  openLater: Set<string>;
  nowMinutes: number;
}): DoctorToday[] {
  const byDoctor = new Map<string, Schedule[]>();
  for (const s of input.schedules) byDoctor.set(s.doctor_id, [...(byDoctor.get(s.doctor_id) ?? []), s]);
  const order: Record<DoctorState, number> = { on_duty: 0, available: 1, off_duty: 2, on_leave: 3 };

  return input.doctors
    .filter((d) => byDoctor.has(d.id) || input.onLeave.has(d.id))
    .map((d) => {
      const shifts = byDoctor.get(d.id) ?? [];
      const inShift = shifts.some((s) => input.nowMinutes >= minutesOf(s.start_time) && input.nowMinutes < minutesOf(s.end_time));
      const state: DoctorState = input.onLeave.has(d.id)
        ? "on_leave"
        : inShift
          ? "on_duty"
          : input.openLater.has(d.id)
            ? "available"
            : "off_duty";
      return { id: d.id, name: d.full_name, specialty: input.departments.get(d.department_code) ?? d.designation ?? "", state };
    })
    .sort((a, b) => order[a.state] - order[b.state] || a.name.localeCompare(b.name));
}

/** The OPD day: earliest start to latest end across today's doctor shifts. */
export function opdOf(schedules: Schedule[], nowMinutes: number): DashboardData["opd"] {
  if (schedules.length === 0) return null;
  const start = Math.min(...schedules.map((s) => minutesOf(s.start_time)));
  const end = Math.max(...schedules.map((s) => minutesOf(s.end_time)));
  const percent = Math.round(Math.min(1, Math.max(0, (nowMinutes - start) / (end - start))) * 100);
  const span = (m: number) => `${Math.floor(m / 60)}h ${m % 60}m`;
  const note =
    nowMinutes < start ? `Opens in ${span(start - nowMinutes)}` : nowMinutes >= end ? "Closed for today" : `${span(end - nowMinutes)} remaining`;
  const clock = (m: number) => formatClock(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  return { start: clock(start), end: clock(end), percent, note };
}

/** Bookings per day for the last `days` days, split into Asha and everyone else. */
export function ashaTrend(rows: { source: Source; created_at: string }[], dates: string[]) {
  const index = new Map(dates.map((d, i) => [d, i]));
  const days = dates.map(() => ({ asha: 0, staff: 0 }));
  for (const r of rows) {
    const day = new Date(r.created_at).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const i = index.get(day);
    if (i === undefined) continue;
    if (r.source === "voice_agent") days[i].asha += 1;
    else days[i].staff += 1;
  }
  const asha = days.reduce((n, d) => n + d.asha, 0);
  const all = asha + days.reduce((n, d) => n + d.staff, 0);
  return { share: all === 0 ? null : Math.round((asha / all) * 100), days };
}
