import type { Metadata } from "next";
import Link from "next/link";
import { AddDoctorButton } from "@/components/admin/add-doctor-button";
import { DoctorActiveSwitch } from "@/components/admin/doctor-active-switch";
import { PageHeader } from "@/components/page-header";
import { SearchBox } from "@/components/search-box";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Doctors" };
export const dynamic = "force-dynamic";

export default async function DoctorsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const supabase = await createClient();
  const [docs, depts, sched] = await Promise.all([
    supabase.from("doctors").select("id, code, full_name, department_code, designation, consultation_fee, slot_minutes, room, is_active").order("full_name"),
    supabase.from("departments").select("code, name, slot_minutes").order("sort_order").order("name"),
    supabase.from("doctor_schedules").select("doctor_id"),
  ]);
  const deptName = new Map((depts.data ?? []).map((d) => [d.code, d.name]));
  const hasSchedule = new Set((sched.data ?? []).map((s) => s.doctor_id));
  const needle = q.trim().toLowerCase();
  const rows = (docs.data ?? []).filter(
    (d) => !needle || [d.full_name, d.code, deptName.get(d.department_code) ?? ""].some((v) => v.toLowerCase().includes(needle)),
  );

  return (
    <div className="w-full">
      <PageHeader title="Doctors" description="Profiles, weekly OPD schedules and leaves." actions={<AddDoctorButton departments={depts.data ?? []} />} />
      <div className="mb-5"><SearchBox placeholder="Name, code or department, then Enter" /></div>
      <div className="overflow-x-auto rounded-[20px] bg-card">
        <table className="rtable w-full text-sm">
          <caption className="sr-only">Doctors</caption>
          <thead className="text-left text-xs text-muted-foreground">
            <tr className="border-b">
              <th scope="col" className="px-4 py-3 font-medium">Doctor</th>
              <th scope="col" className="px-3 py-3 font-medium">Department</th>
              <th scope="col" className="hidden px-3 py-3 font-medium md:table-cell">Designation</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Fee</th>
              <th scope="col" className="hidden px-3 py-3 text-right font-medium sm:table-cell">Slot</th>
              <th scope="col" className="px-4 py-3 font-medium">Active</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((d) => (
              <tr key={d.id} className={cn("hover:bg-secondary/40", !d.is_active && "text-muted-foreground")}>
                <td className="px-4 py-3">
                  <Link href={`/admin/doctors/${d.id}`} className="font-medium text-foreground hover:text-primary hover:underline">{d.full_name}</Link>
                  <span className="block font-mono text-xs text-muted-foreground">
                    {d.code}{d.room ? ` · Room ${d.room}` : ""}
                    {!hasSchedule.has(d.id) ? <span className="ml-2 font-sans font-medium text-amber-700">No schedule yet</span> : null}
                  </span>
                </td>
                <td className="px-3 py-3">{deptName.get(d.department_code) ?? d.department_code}</td>
                <td data-label="Designation" className="rt-show hidden px-3 py-3 md:table-cell">{d.designation ?? "—"}</td>
                <td data-label="Fee" className="px-3 py-3 text-right tabular-nums">Rs {d.consultation_fee}</td>
                <td data-label="Slot length" className="rt-show hidden px-3 py-3 text-right tabular-nums sm:table-cell">{d.slot_minutes} min</td>
                <td className="rt-end px-4 py-3"><DoctorActiveSwitch id={d.id} name={d.full_name} active={d.is_active} /></td>
              </tr>
            ))}
            {rows.length === 0 ? <tr><td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">No doctors match.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
