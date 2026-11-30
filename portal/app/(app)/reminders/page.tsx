import type { Metadata } from "next";
import Link from "next/link";
import { StatTile } from "@/components/stat-tile";
import { formatInTimeZone } from "date-fns-tz";
import { Check, Download, Info, PhoneMissed, Clock, X } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ReminderBadge, StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import type { ReminderStatus, Status } from "@/lib/appointments";
import { formatPhone } from "@/lib/phone";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { TZ, addDays, dateAtNoonIST, todayIST } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Reminders" };
export const dynamic = "force-dynamic";

type Due = { phone: string; patient_name: string; doctor_name: string; department: string; appointment_day: string; appointment_time: string; booking_code: string; booking_code_spoken: string };
type Tomorrow = { id: string; booking_code: string; patient_name: string; phone: string; doctor_name: string; time_label: string; start_time: string; status: Status; reminder_status: ReminderStatus };

export default async function RemindersPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireStaff();
  const { tab: rawTab } = await searchParams;
  const tab = rawTab === "status" ? "status" : "due";
  const tomorrow = addDays(todayIST(), 1);
  const supabase = await createClient();

  const [due, all] = await Promise.all([
    supabase.from("v_reminders_due").select("phone, patient_name, doctor_name, department, appointment_day, appointment_time, booking_code, booking_code_spoken").limit(5000),
    supabase.from("v_appointments").select("id, booking_code, patient_name, phone, doctor_name, time_label, start_time, status, reminder_status")
      .eq("appt_date", tomorrow).not("status", "in", "(cancelled,rescheduled)").order("start_time").limit(2000),
  ]);
  const dueRows = (due.data ?? []) as Due[];
  const tmr = (all.data ?? []) as Tomorrow[];
  const counts = {
    pending: tmr.filter((a) => a.reminder_status === "pending").length,
    confirmed: tmr.filter((a) => a.reminder_status === "confirmed").length,
    declined: tmr.filter((a) => a.reminder_status === "declined").length,
    no_answer: tmr.filter((a) => a.reminder_status === "no_answer").length,
  };
  const tomorrowLabel = formatInTimeZone(dateAtNoonIST(tomorrow), TZ, "EEEE, d MMMM");

  const tabCls = (active: boolean) =>
    cn("inline-flex h-10 items-center border-b-2 px-4 text-sm font-medium", active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground");

  return (
    <div className="w-full">
      <PageHeader
        title="Reminders"
        description={`Reminder calls for tomorrow, ${tomorrowLabel}.`}
        actions={
          <Button asChild>
            <a href="/api/export/reminders" download><Download /> Download CSV for Rasen</a>
          </Button>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile label="To call" value={counts.pending} note="reminders not sent yet" icon={Clock} tone="asha" />
        <StatTile label="Coming" value={counts.confirmed} note="confirmed on the reminder call" icon={Check} tone={counts.confirmed ? "good" : "default"} />
        <StatTile label="Not coming" value={counts.declined} note="said they won't come" icon={X} tone={counts.declined ? "alert" : "default"} />
        <StatTile label="No answer" value={counts.no_answer} note="didn't pick up" icon={PhoneMissed} tone={counts.no_answer ? "warn" : "default"} />
      </div>

      <nav className="mb-4 flex border-b" aria-label="Reminder views">
        <Link href="/reminders" className={tabCls(tab === "due")} aria-current={tab === "due" ? "page" : undefined}>Call list ({dueRows.length})</Link>
        <Link href="/reminders?tab=status" className={tabCls(tab === "status")} aria-current={tab === "status" ? "page" : undefined}>All of tomorrow ({tmr.length})</Link>
      </nav>

      {tab === "due" ? (
        <>
          <div className="mb-4 flex items-start gap-3 rounded-[20px] bg-accent p-4 text-sm text-accent-foreground">
            <Info className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-medium">How to send tomorrow&apos;s reminders</p>
              <ol className="mt-1 list-decimal space-y-0.5 pl-5">
                <li>Click <span className="font-medium">Download CSV for Rasen</span> (top right).</li>
                <li>In Rasen, open <span className="font-medium">Campaigns → Kifi Hospital – Reminders</span> and upload the file.</li>
                <li>Schedule it for <span className="font-medium">4–7 PM</span> today. Answers update the counts above.</li>
              </ol>
            </div>
          </div>
          {dueRows.length === 0 ? (
            <div className="rounded-[20px] bg-card px-6 py-14 text-center text-sm text-muted-foreground">
              Nobody to remind for tomorrow. Everyone booked has already been called, or there are no bookings yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-[20px] bg-card">
              <table className="rtable w-full text-sm">
                <caption className="sr-only">Patients to call with a reminder</caption>
                <thead className="text-left text-xs text-muted-foreground">
                  <tr className="border-b">
                    <th scope="col" className="px-4 py-3 font-medium">Time</th>
                    <th scope="col" className="px-3 py-3 font-medium">Patient</th>
                    <th scope="col" className="px-3 py-3 font-medium">Phone</th>
                    <th scope="col" className="hidden px-3 py-3 font-medium md:table-cell">Doctor</th>
                    <th scope="col" className="px-4 py-3 font-medium">Code</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {dueRows.map((r) => (
                    <tr key={r.booking_code}>
                      <td className="px-4 py-3 font-medium tabular-nums">{r.appointment_time}</td>
                      <td className="px-3 py-3">{r.patient_name}</td>
                      <td data-label="Phone" className="px-3 py-3 tabular-nums">{formatPhone(r.phone)}</td>
                      <td className="rt-show hidden px-3 py-3 md:table-cell">{r.doctor_name}<span className="block text-xs text-muted-foreground">{r.department}</span></td>
                      <td data-label="Booking code" className="px-4 py-3 font-mono text-[13px] font-semibold">{r.booking_code}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : tmr.length === 0 ? (
        <div className="rounded-[20px] bg-card px-6 py-14 text-center text-sm text-muted-foreground">No appointments tomorrow yet.</div>
      ) : (
        <div className="overflow-x-auto rounded-[20px] bg-card">
          <table className="rtable w-full text-sm">
            <caption className="sr-only">Tomorrow&apos;s appointments and reminder answers</caption>
            <thead className="text-left text-xs text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="px-4 py-3 font-medium">Time</th>
                <th scope="col" className="px-3 py-3 font-medium">Patient</th>
                <th scope="col" className="hidden px-3 py-3 font-medium md:table-cell">Doctor</th>
                <th scope="col" className="px-3 py-3 font-medium">Reminder</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {tmr.map((a) => (
                <tr key={a.id} className="hover:bg-secondary/40">
                  <td className="px-4 py-3 font-medium tabular-nums">{a.time_label}</td>
                  <td className="px-3 py-3">
                    <Link href={`/appointments/${a.id}`} className="font-medium hover:text-primary hover:underline">{a.patient_name}</Link>
                    <span className="block font-mono text-xs text-muted-foreground">{a.booking_code}</span>
                  </td>
                  <td className="rt-show hidden px-3 py-3 md:table-cell">{a.doctor_name}</td>
                  <td className="px-3 py-3">
                    {a.reminder_status === "not_needed" ? <span className="text-xs text-muted-foreground">Not needed</span> : <ReminderBadge status={a.reminder_status} />}
                  </td>
                  <td className="rt-end px-4 py-3"><StatusBadge status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
