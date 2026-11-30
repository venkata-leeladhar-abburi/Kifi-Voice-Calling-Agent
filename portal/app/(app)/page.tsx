import type { Metadata } from "next";
import { TodayBoard } from "@/components/today-board";
import { TodayDashboard } from "@/components/today-dashboard";
import { APPOINTMENT_COLUMNS, type Appointment, type Source } from "@/lib/appointments";
import { HOSPITAL_NAME } from "@/lib/brand";
import { ashaTrend, doctorsToday, opdOf, overviewOf, upcomingOf, type DashboardData } from "@/lib/dashboard";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { addDays, formatLongDateIST, formatTimeIST, nowMinutesIST, todayIST } from "@/lib/time";

export const metadata: Metadata = { title: "Today" };
export const dynamic = "force-dynamic";

export default async function TodayPage() {
  await requireStaff();
  const supabase = await createClient();
  const today = todayIST();
  const startOfTodayIST = `${today}T00:00:00+05:30`;
  const weekday = new Date(`${today}T12:00:00+05:30`).getUTCDay(); // 0 = Sunday, same as doctor_schedules
  const dates = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const now = nowMinutesIST();

  const [appts, settings, calls, doctors, departments, schedules, leaves, slots, trend, newPatients] = await Promise.all([
    supabase.from("v_appointments").select(APPOINTMENT_COLUMNS).eq("appt_date", today).neq("status", "rescheduled").order("start_time"),
    supabase.from("hospital_settings").select("name, grace_minutes, booking_window_days").eq("id", 1).maybeSingle(),
    supabase.from("call_logs").select("id, outcome, summary, started_at").gte("started_at", startOfTodayIST).order("started_at", { ascending: false }),
    supabase.from("doctors").select("id, full_name, designation, department_code").eq("is_active", true),
    supabase.from("departments").select("code, name"),
    supabase.from("doctor_schedules").select("doctor_id, start_time, end_time").eq("weekday", weekday),
    supabase.from("doctor_leaves").select("doctor_id").lte("start_date", today).gte("end_date", today),
    supabase.from("slots").select("doctor_id, start_time, status").eq("slot_date", today),
    supabase.from("appointments").select("source, created_at").gte("created_at", `${dates[0]}T00:00:00+05:30`).limit(5000),
    supabase.from("patients").select("id", { count: "exact", head: true }).gte("created_at", startOfTodayIST),
  ]);

  const rows = (appts.data ?? []) as unknown as Appointment[];
  const grace = settings.data?.grace_minutes ?? 15;
  const callRows = calls.data ?? [];
  const slotRows = slots.data ?? [];
  const usable = slotRows.filter((s) => s.status !== "blocked");
  const onLeave = new Set((leaves.data ?? []).map((l) => l.doctor_id));
  const activeIds = new Set((doctors.data ?? []).map((d) => d.id));
  const todaysShifts = (schedules.data ?? []).filter((s) => activeIds.has(s.doctor_id) && !onLeave.has(s.doctor_id));
  const overview = overviewOf(rows);
  const upcoming = upcomingOf(rows, now, grace);
  const lastCall = callRows.find((c) => c.summary);
  const nowTime = `${String(Math.floor(now / 60)).padStart(2, "0")}:${String(now % 60).padStart(2, "0")}`;

  const data: DashboardData = {
    hospitalName: settings.data?.name ?? HOSPITAL_NAME,
    dateLabel: formatLongDateIST(new Date()),
    overview,
    doctors: doctorsToday({
      doctors: doctors.data ?? [],
      departments: new Map((departments.data ?? []).map((d) => [d.code, d.name])),
      schedules: todaysShifts,
      onLeave,
      openLater: new Set(slotRows.filter((s) => s.status === "open" && s.start_time.slice(0, 5) > nowTime).map((s) => s.doctor_id)),
      nowMinutes: now,
    }),
    upcoming: upcoming.items,
    upcomingCount: upcoming.count,
    asha: ashaTrend((trend.data ?? []) as { source: Source; created_at: string }[], dates),
    opd: opdOf(todaysShifts, now),
    activity: {
      calls: callRows.length,
      callsBooked: callRows.filter((c) => c.outcome === "booked").length,
      walkIns: rows.filter((a) => a.source === "walk_in").length,
      newPatients: newPatients.count ?? 0,
    },
    flow: {
      seen: overview.seen,
      upcoming: overview.upcoming,
      missed: overview.missed,
      slotsBooked: usable.length === 0 ? null : Math.round((usable.filter((s) => s.status === "booked").length / usable.length) * 100),
    },
    assistant: {
      callsToday: callRows.length,
      lastCall: lastCall ? { id: lastCall.id, summary: lastCall.summary!, outcome: lastCall.outcome, at: formatTimeIST(new Date(lastCall.started_at!)) } : null,
    },
  };

  return (
    <div className="grid gap-10">
      <TodayDashboard data={data} />
      <section aria-labelledby="board-title" className="grid gap-4">
        <h2 id="board-title" className="text-xl font-medium tracking-[-0.01em]">All appointments today</h2>
        {appts.error ? (
          <p role="alert" className="rounded-2xl bg-card px-4 py-3 text-sm text-destructive">
            Couldn&apos;t load today&apos;s appointments: {appts.error.message}
          </p>
        ) : (
          <TodayBoard
            rows={rows}
            today={today}
            graceMinutes={grace}
            bookingWindowDays={settings.data?.booking_window_days ?? 14}
            aiToday={data.asha.days[data.asha.days.length - 1].asha}
            callsToday={callRows.length}
            hideKpis
          />
        )}
      </section>
    </div>
  );
}
