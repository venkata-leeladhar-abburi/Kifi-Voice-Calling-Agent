import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DoctorActiveSwitch } from "@/components/admin/doctor-active-switch";
import { DoctorForm } from "@/components/admin/doctor-form";
import { KeyMissingBanner } from "@/components/admin/field";
import { LeavesEditor, type Leave } from "@/components/admin/leaves-editor";
import { ScheduleEditor } from "@/components/admin/schedule-editor";
import { Card, CardContent } from "@/components/ui/card";
import { hasServiceKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { todayIST } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Doctor" };
export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function DoctorPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab: rawTab } = await searchParams;
  const tab = rawTab === "schedule" || rawTab === "leaves" ? rawTab : "profile";
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const today = todayIST();

  const [doc, depts, sched, leaves] = await Promise.all([
    supabase.from("doctors").select("id, code, full_name, gender, department_code, designation, qualification, experience_years, languages, consultation_fee, slot_minutes, special_interests, room, is_active").eq("id", id).maybeSingle(),
    supabase.from("departments").select("code, name, slot_minutes").order("sort_order").order("name"),
    supabase.from("doctor_schedules").select("weekday, start_time, end_time").eq("doctor_id", id).order("weekday").order("start_time"),
    supabase.from("doctor_leaves").select("id, start_date, end_date, reason").eq("doctor_id", id).order("start_date", { ascending: false }).limit(100),
  ]);
  const d = doc.data;
  if (!d) notFound();

  // Patients still booked during upcoming leaves
  const upcomingLeaves = (leaves.data ?? []).filter((l) => l.end_date >= today);
  let booked: { id: string; patient_name: string; date_label: string; time_label: string; appt_date: string }[] = [];
  if (upcomingLeaves.length) {
    const from = upcomingLeaves.reduce((m, l) => (l.start_date < m ? l.start_date : m), upcomingLeaves[0].start_date);
    const to = upcomingLeaves.reduce((m, l) => (l.end_date > m ? l.end_date : m), upcomingLeaves[0].end_date);
    const { data } = await supabase.from("v_appointments").select("id, patient_name, date_label, time_label, appt_date")
      .eq("doctor_id", id).in("status", ["booked", "confirmed"]).gte("appt_date", from > today ? from : today).lte("appt_date", to).order("appt_date");
    booked = data ?? [];
  }
  const leaveRows: Leave[] = (leaves.data ?? []).map((l) => ({
    ...l,
    affected: l.end_date >= today ? booked.filter((a) => a.appt_date >= l.start_date && a.appt_date <= l.end_date) : [],
  }));
  const deptName = depts.data?.find((x) => x.code === d.department_code)?.name ?? d.department_code;
  const tabs = [
    { key: "profile", label: "Profile" },
    { key: "schedule", label: "Weekly schedule" },
    { key: "leaves", label: `Leaves${upcomingLeaves.length ? ` (${upcomingLeaves.length})` : ""}` },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/admin/doctors" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Doctors
      </Link>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{d.full_name}</h1>
          <p className="mt-1 text-sm text-muted-foreground"><span className="font-mono">{d.code}</span> · {deptName}{d.room ? ` · Room ${d.room}` : ""}</p>
        </div>
        <label className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2 text-sm">
          {d.is_active ? "Active" : "Inactive"}
          <DoctorActiveSwitch id={d.id} name={d.full_name} active={d.is_active} />
        </label>
      </div>

      <nav className="mb-5 flex border-b" aria-label="Doctor sections">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/admin/doctors/${id}${t.key === "profile" ? "" : `?tab=${t.key}`}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn("inline-flex h-10 items-center border-b-2 px-4 text-sm font-medium", tab === t.key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "profile" ? (
        <Card><CardContent>
          <DoctorForm
            departments={depts.data ?? []}
            doctor={{
              id: d.id, code: d.code, full_name: d.full_name, gender: d.gender, department_code: d.department_code,
              designation: d.designation ?? "", qualification: d.qualification ?? "", experience_years: d.experience_years,
              languages: d.languages ?? [], consultation_fee: d.consultation_fee, slot_minutes: d.slot_minutes,
              special_interests: d.special_interests ?? "", room: d.room ?? "",
            }}
          />
        </CardContent></Card>
      ) : tab === "schedule" ? (
        <>
          {!hasServiceKey() ? <KeyMissingBanner what="apply schedule changes to future slots" /> : null}
          <ScheduleEditor doctorId={id} slotMinutes={d.slot_minutes} initial={sched.data ?? []} canApply={hasServiceKey()} />
        </>
      ) : (
        <LeavesEditor doctorId={id} leaves={leaveRows} today={today} />
      )}
    </div>
  );
}
