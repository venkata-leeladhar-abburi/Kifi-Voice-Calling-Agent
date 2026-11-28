import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { TodayBoard } from "@/components/today-board";
import { APPOINTMENT_COLUMNS, type Appointment } from "@/lib/appointments";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { formatLongDateIST, greetingIST, todayIST } from "@/lib/time";

export const metadata: Metadata = { title: "Today" };
export const dynamic = "force-dynamic";

export default async function TodayPage() {
  const staff = await requireStaff();
  const supabase = await createClient();
  const today = todayIST();
  const startOfTodayIST = `${today}T00:00:00+05:30`;

  const [appts, settings, aiToday, calls] = await Promise.all([
    supabase.from("v_appointments").select(APPOINTMENT_COLUMNS).eq("appt_date", today).neq("status", "rescheduled").order("start_time"),
    supabase.from("hospital_settings").select("grace_minutes, booking_window_days").eq("id", 1).maybeSingle(),
    supabase.from("appointments").select("id", { count: "exact", head: true }).eq("source", "voice_agent").gte("created_at", startOfTodayIST),
    supabase.from("call_logs").select("id", { count: "exact", head: true }).gte("started_at", startOfTodayIST),
  ]);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title={`${greetingIST()}, ${staff.fullName.split(" ")[0]}`} description={formatLongDateIST(new Date())} />
      {appts.error ? (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          Couldn&apos;t load today&apos;s appointments: {appts.error.message}
        </p>
      ) : (
        <TodayBoard
          rows={(appts.data ?? []) as unknown as Appointment[]}
          today={today}
          graceMinutes={settings.data?.grace_minutes ?? 15}
          bookingWindowDays={settings.data?.booking_window_days ?? 14}
          aiToday={aiToday.count ?? 0}
          callsToday={calls.count ?? 0}
        />
      )}
    </div>
  );
}
