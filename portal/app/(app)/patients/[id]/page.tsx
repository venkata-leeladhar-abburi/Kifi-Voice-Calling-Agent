import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarPlus, PauseCircle, PhoneCall } from "lucide-react";
import { formatInTimeZone } from "date-fns-tz";
import { ClearPauseButton } from "@/components/clear-pause-button";
import { SourceBadge, StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { APPOINTMENT_COLUMNS, patientLine, type Appointment } from "@/lib/appointments";
import { formatPhone, telHref } from "@/lib/phone";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { TZ, dateAtNoonIST, formatStampIST, todayIST } from "@/lib/time";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = { title: "Patient" };

export default async function PatientPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();

  const { data: p } = await supabase
    .from("patients").select("id, phone, full_name, email, no_show_count, booking_paused, created_at").eq("id", id).maybeSingle();
  if (!p) notFound();

  const [appts, calls, settings] = await Promise.all([
    supabase.from("v_appointments").select(APPOINTMENT_COLUMNS).eq("patient_id", id).order("appt_date", { ascending: false }).order("start_time", { ascending: false }).limit(200),
    supabase.from("call_logs").select("id, started_at, duration_seconds, outcome").eq("phone", p.phone).order("started_at", { ascending: false }).limit(10),
    supabase.from("hospital_settings").select("max_no_shows").eq("id", 1).maybeSingle(),
  ]);
  const rows = (appts.data ?? []) as unknown as Appointment[];
  const today = todayIST();
  const upcoming = rows.filter((a) => a.appt_date >= today && (a.status === "booked" || a.status === "confirmed")).reverse();
  const past = rows.filter((a) => !upcoming.includes(a));
  const people = [...new Set(rows.map((a) => a.patient_name))];
  const name = p.full_name ?? rows[0]?.patient_name ?? "Patient";
  const fmtDay = (d: string) => formatInTimeZone(dateAtNoonIST(d), TZ, "EEE, d MMM yyyy");

  const table = (list: Appointment[], empty: string) =>
    list.length === 0 ? (
      <p className="px-6 py-8 text-center text-sm text-muted-foreground">{empty}</p>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground">
            <tr className="border-b">
              <th scope="col" className="px-4 py-2 font-medium">When</th>
              <th scope="col" className="px-3 py-2 font-medium">Code</th>
              <th scope="col" className="px-3 py-2 font-medium">Patient</th>
              <th scope="col" className="hidden px-3 py-2 font-medium md:table-cell">Doctor</th>
              <th scope="col" className="hidden px-3 py-2 font-medium lg:table-cell">Source</th>
              <th scope="col" className="px-4 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {list.map((a) => (
              <tr key={a.id} className="hover:bg-secondary/40">
                <td className="px-4 py-3 whitespace-nowrap"><span className="font-medium">{fmtDay(a.appt_date)}</span><span className="block text-xs text-muted-foreground tabular-nums">{a.time_label}</span></td>
                <td className="px-3 py-3"><Link href={`/appointments/${a.id}`} className="font-mono text-[13px] font-semibold hover:text-primary hover:underline">{a.booking_code}</Link></td>
                <td className="px-3 py-3">{a.patient_name}<span className="block text-xs text-muted-foreground">{patientLine(a)}</span></td>
                <td className="hidden px-3 py-3 md:table-cell">{a.doctor_name}<span className="block text-xs text-muted-foreground">{a.department_name}</span></td>
                <td className="hidden px-3 py-3 lg:table-cell"><SourceBadge source={a.source} /></td>
                <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/patients" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Patients
      </Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            <a href={telHref(p.phone)} className="font-medium text-foreground tabular-nums hover:text-primary hover:underline">{formatPhone(p.phone)}</a>
            {p.email ? ` · ${p.email}` : ""} · first seen {formatStampIST(p.created_at)}
          </p>
          {people.length > 1 ? <p className="mt-1 text-sm text-muted-foreground">Also booked on this number: {people.filter((n) => n !== name).join(", ")}</p> : null}
        </div>
        <Button asChild><Link href={`/book?phone=${encodeURIComponent(p.phone.replace(/^\+91/, ""))}`}><CalendarPlus /> Book for this number</Link></Button>
      </div>

      {p.booking_paused ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="flex items-start gap-2 text-sm text-amber-900">
            <PauseCircle className="mt-0.5 size-4 shrink-0" />
            <span>
              <span className="font-medium">Phone booking is paused</span> after {p.no_show_count} missed appointments
              {settings.data?.max_no_shows ? ` (limit ${settings.data.max_no_shows})` : ""}. Asha won&apos;t book for this number; reception still can.
            </span>
          </p>
          <ClearPauseButton patientId={p.id} />
        </div>
      ) : null}

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Appointments", rows.length],
          ["Upcoming", upcoming.length],
          ["Completed", rows.filter((a) => a.status === "completed").length],
          ["No-shows", p.no_show_count],
        ].map(([l, v]) => (
          <div key={l} className="rounded-xl border bg-card p-4">
            <p className="text-sm text-muted-foreground">{l}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{v}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6">
        <Card className="gap-0 overflow-hidden pb-0">
          <CardHeader className="border-b pb-4"><CardTitle>Upcoming</CardTitle></CardHeader>
          <CardContent className="px-0">{table(upcoming, "No upcoming appointments.")}</CardContent>
        </Card>
        <Card className="gap-0 overflow-hidden pb-0">
          <CardHeader className="border-b pb-4"><CardTitle>History</CardTitle></CardHeader>
          <CardContent className="px-0">{table(past, "No past appointments.")}</CardContent>
        </Card>
        {calls.data && calls.data.length ? (
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><PhoneCall className="size-4 text-primary" /> Calls from this number</CardTitle></CardHeader>
            <CardContent>
              <ul className="divide-y text-sm">
                {calls.data.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-4 py-2.5">
                    <Link href={`/calls?call=${c.id}`} className="hover:text-primary hover:underline">{c.started_at ? formatStampIST(c.started_at) : "Unknown time"}</Link>
                    <span className="text-muted-foreground tabular-nums">
                      {c.outcome ?? "—"}{c.duration_seconds ? ` · ${Math.floor(c.duration_seconds / 60)}:${String(c.duration_seconds % 60).padStart(2, "0")}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
