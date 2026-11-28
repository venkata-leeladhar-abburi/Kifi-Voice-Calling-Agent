import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ScheduleControls } from "@/components/schedule-controls";
import { ScheduleDay, type DayCell, type DayDoctor } from "@/components/schedule-day";
import { ScheduleWeek, type WeekRow } from "@/components/schedule-week";
import { minutesOf, type Status } from "@/lib/appointments";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { addDays, todayIST } from "@/lib/time";

export const metadata: Metadata = { title: "Doctor schedule" };
export const dynamic = "force-dynamic";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

type SlotRow = { id: string; doctor_id: string; slot_date: string; start_time: string; status: "open" | "booked" | "blocked"; blocked_reason: string | null };

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ date?: string; dept?: string; view?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const today = todayIST();
  const date = sp.date && DATE.test(sp.date) ? sp.date : today;
  const view = sp.view === "week" ? "week" : "day";
  const supabase = await createClient();

  const { data: depts } = await supabase.from("departments").select("code, name").eq("is_active", true).order("sort_order").order("name");
  const departments = depts ?? [];
  const dept = departments.find((d) => d.code === sp.dept)?.code ?? departments[0]?.code ?? "";

  const { data: docs } = await supabase
    .from("doctors").select("id, full_name, room").eq("department_code", dept).eq("is_active", true).order("full_name");
  const doctors = docs ?? [];
  const ids = doctors.map((d) => d.id);

  const header = (
    <ScheduleControls date={date} today={today} view={view} dept={dept} departments={departments} />
  );

  if (view === "week") {
    // One query per day keeps each under the API's 1000-row limit.
    const days = Array.from({ length: 7 }, (_, i) => addDays(date, i));
    const results = ids.length
      ? await Promise.all(days.map((d) => supabase.from("slots").select("doctor_id, status").eq("slot_date", d).in("doctor_id", ids).limit(1000)))
      : [];
    const rows: WeekRow[] = doctors.map((doc) => ({
      id: doc.id,
      name: doc.full_name,
      room: doc.room,
      days: days.map((d, i) => {
        const mine = (results[i]?.data ?? []).filter((s) => s.doctor_id === doc.id);
        return {
          date: d,
          booked: mine.filter((s) => s.status === "booked").length,
          open: mine.filter((s) => s.status === "open").length,
          blocked: mine.filter((s) => s.status === "blocked").length,
        };
      }),
    }));
    return (
      <div className="mx-auto max-w-7xl">
        <PageHeader title="Doctor schedule" description="How full each doctor is over the week. Click a day to see its slots." />
        {header}
        <ScheduleWeek rows={rows} days={days} today={today} dept={dept} />
      </div>
    );
  }

  const [slotsRes, apptsRes] = ids.length
    ? await Promise.all([
        supabase.from("slots").select("id, doctor_id, slot_date, start_time, status, blocked_reason").eq("slot_date", date).in("doctor_id", ids).order("start_time").limit(1000),
        supabase
          .from("appointments")
          .select("id, slot_id, patient_name, status")
          .eq("appt_date", date)
          .eq("department_code", dept)
          .not("slot_id", "is", null)
          .not("status", "in", "(cancelled,rescheduled)"),
      ])
    : [{ data: [] }, { data: [] }];

  const apptBySlot = new Map((apptsRes.data ?? []).map((a) => [a.slot_id as string, a as { id: string; patient_name: string; status: Status }]));
  const slots = (slotsRes.data ?? []) as SlotRow[];
  const times = [...new Set(slots.map((s) => s.start_time))].sort((a, b) => minutesOf(a) - minutesOf(b));
  const cells: Record<string, Record<string, DayCell>> = {};
  for (const s of slots) {
    const appt = apptBySlot.get(s.id);
    (cells[s.doctor_id] ??= {})[s.start_time] = {
      slotId: s.id,
      status: s.status,
      blockedReason: s.blocked_reason,
      appt: appt ? { id: appt.id, patientName: appt.patient_name, status: appt.status } : null,
    };
  }
  const working: DayDoctor[] = doctors
    .filter((d) => cells[d.id])
    .map((d) => {
      const c = Object.values(cells[d.id]);
      return { id: d.id, name: d.full_name, room: d.room, booked: c.filter((x) => x.status === "booked").length, total: c.length };
    });
  const notWorking = doctors.filter((d) => !cells[d.id]).map((d) => d.full_name);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Doctor schedule" description="Click a free slot to book or block it. Click a booked slot to open the appointment." />
      {header}
      <ScheduleDay date={date} today={today} times={times} doctors={working} cells={cells} notWorking={notWorking} />
    </div>
  );
}
