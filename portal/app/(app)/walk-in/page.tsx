import type { Metadata } from "next";
import { formatInTimeZone } from "date-fns-tz";
import { PageHeader } from "@/components/page-header";
import { WalkInForm, type WalkInDoctor } from "@/components/walk-in-form";
import { WalkInList } from "@/components/walk-in-list";
import { APPOINTMENT_COLUMNS, minutesOf, type Appointment } from "@/lib/appointments";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { TZ, formatClock, todayIST } from "@/lib/time";

export const metadata: Metadata = { title: "Walk-in" };
export const dynamic = "force-dynamic";

export default async function WalkInPage() {
  await requireStaff();
  const supabase = await createClient();
  const now = new Date();
  const today = todayIST(now);
  const weekday = Number(formatInTimeZone(now, TZ, "i")) % 7; // ISO 1=Mon..7=Sun -> 0=Sun
  const nowMin = minutesOf(formatInTimeZone(now, TZ, "HH:mm"));

  const [docs, depts, schedules, leaves, holiday, walkIns, settings] = await Promise.all([
    supabase.from("doctors").select("id, code, full_name, department_code, room").eq("is_active", true).order("full_name"),
    supabase.from("departments").select("code, name"),
    supabase.from("doctor_schedules").select("doctor_id, start_time, end_time").eq("weekday", weekday),
    supabase.from("doctor_leaves").select("doctor_id").lte("start_date", today).gte("end_date", today),
    supabase.from("hospital_holidays").select("name").eq("holiday_date", today).maybeSingle(),
    supabase.from("v_appointments").select(APPOINTMENT_COLUMNS).eq("appt_date", today).eq("source", "walk_in").order("created_at", { ascending: false }),
    supabase.from("hospital_settings").select("booking_window_days").eq("id", 1).maybeSingle(),
  ]);

  const deptName = new Map((depts.data ?? []).map((d) => [d.code, d.name]));
  const onLeave = new Set((leaves.data ?? []).map((l) => l.doctor_id));
  const byDoctor = new Map<string, { start: string; end: string }[]>();
  for (const s of schedules.data ?? []) {
    if (!byDoctor.has(s.doctor_id)) byDoctor.set(s.doctor_id, []);
    byDoctor.get(s.doctor_id)!.push({ start: s.start_time, end: s.end_time });
  }

  const doctors: WalkInDoctor[] = (docs.data ?? []).map((d) => {
    const blocks = (byDoctor.get(d.id) ?? []).sort((a, b) => minutesOf(a.start) - minutesOf(b.start));
    const current = blocks.find((b) => nowMin >= minutesOf(b.start) && nowMin < minutesOf(b.end));
    const later = blocks.find((b) => minutesOf(b.start) > nowMin);
    let state: WalkInDoctor["state"] = "off";
    let hint = "Not in OPD today";
    if (holiday.data) hint = `Hospital holiday: ${holiday.data.name}`;
    else if (onLeave.has(d.id)) hint = "On leave today";
    else if (current) {
      state = "now";
      hint = `In OPD now · until ${formatClock(current.end)}`;
    } else if (later) {
      state = "later";
      hint = `OPD later today · ${formatClock(later.start)}–${formatClock(later.end)}`;
    } else if (blocks.length) hint = "OPD finished for today";
    return { code: d.code, name: d.full_name, department: deptName.get(d.department_code) ?? d.department_code, room: d.room, state, hint };
  });

  const inOpd = doctors.filter((d) => d.state === "now").length;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Walk-in"
        description={`Add a patient who is at the desk now. They join today's queue as Arrived. ${inOpd} ${inOpd === 1 ? "doctor is" : "doctors are"} in OPD right now.`}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[400px_minmax(0,1fr)]">
        <WalkInForm doctors={doctors} />
        <WalkInList rows={(walkIns.data ?? []) as unknown as Appointment[]} bookingWindowDays={settings.data?.booking_window_days ?? 14} />
      </div>
    </div>
  );
}
