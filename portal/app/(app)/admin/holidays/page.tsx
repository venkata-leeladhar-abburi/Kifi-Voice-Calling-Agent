import type { Metadata } from "next";
import { HolidaysEditor } from "@/components/admin/holidays-editor";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { todayIST } from "@/lib/time";

export const metadata: Metadata = { title: "Holidays" };
export const dynamic = "force-dynamic";

export default async function HolidaysPage() {
  const supabase = await createClient();
  const today = todayIST();
  const { data: holidays } = await supabase.from("hospital_holidays").select("holiday_date, name").order("holiday_date");
  const upcomingDates = (holidays ?? []).filter((h) => h.holiday_date >= today).map((h) => h.holiday_date);
  const bookedCounts: Record<string, number> = {};
  if (upcomingDates.length) {
    const { data } = await supabase.from("appointments").select("appt_date").in("appt_date", upcomingDates).in("status", ["booked", "confirmed"]);
    (data ?? []).forEach((a) => (bookedCounts[a.appt_date] = (bookedCounts[a.appt_date] ?? 0) + 1));
  }
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Holidays" description="Days the OPD is closed. Adding one blocks that day's free slots; Asha tells callers the hospital is closed." />
      <HolidaysEditor holidays={holidays ?? []} today={today} bookedCounts={bookedCounts} />
    </div>
  );
}
