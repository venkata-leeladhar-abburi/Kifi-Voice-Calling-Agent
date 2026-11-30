import type { Metadata } from "next";
import { DepartmentEdit, type Dept } from "@/components/admin/department-row";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Departments" };
export const dynamic = "force-dynamic";

export default async function DepartmentsPage() {
  const supabase = await createClient();
  const [depts, docs] = await Promise.all([
    supabase.from("departments").select("code, name, name_hi, location, slot_minutes, sunday_opd, is_active, description, services, sort_order").order("sort_order").order("name"),
    supabase.from("doctors").select("department_code").eq("is_active", true),
  ]);
  const count = new Map<string, number>();
  (docs.data ?? []).forEach((d) => count.set(d.department_code, (count.get(d.department_code) ?? 0) + 1));
  const rows: Dept[] = (depts.data ?? []).map((d) => ({
    ...d, name_hi: d.name_hi ?? "", location: d.location ?? "", description: d.description ?? "", services: d.services ?? "", doctors: count.get(d.code) ?? 0,
  }));

  return (
    <div className="w-full">
      <PageHeader title="Departments" description="Names, locations and OPD rules. Asha uses these on every call." />
      <div className="overflow-x-auto rounded-[20px] bg-card">
        <table className="rtable w-full text-sm">
          <caption className="sr-only">Departments</caption>
          <thead className="text-left text-xs text-muted-foreground">
            <tr className="border-b">
              <th scope="col" className="px-4 py-3 font-medium">Department</th>
              <th scope="col" className="hidden px-3 py-3 font-medium md:table-cell">Location</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Doctors</th>
              <th scope="col" className="hidden px-3 py-3 text-right font-medium sm:table-cell">Slot</th>
              <th scope="col" className="hidden px-3 py-3 font-medium sm:table-cell">Sunday</th>
              <th scope="col" className="px-3 py-3 font-medium">Status</th>
              <th scope="col" className="px-4 py-3"><span className="sr-only">Edit</span></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((d) => (
              <tr key={d.code} className={cn("hover:bg-secondary/40", !d.is_active && "text-muted-foreground")}>
                <td className="px-4 py-3">
                  <span className="font-medium text-foreground">{d.name}</span>
                  <span className="block text-xs text-muted-foreground"><span className="font-mono">{d.code}</span>{d.name_hi ? ` · ${d.name_hi}` : ""}</span>
                </td>
                <td data-label="Location" className="rt-show hidden px-3 py-3 md:table-cell">{d.location || "—"}</td>
                <td data-label="Doctors" className="px-3 py-3 text-right tabular-nums">{d.doctors}</td>
                <td data-label="Slot length" className="rt-show hidden px-3 py-3 text-right tabular-nums sm:table-cell">{d.slot_minutes} min</td>
                <td data-label="Sunday OPD" className="rt-show hidden px-3 py-3 sm:table-cell">{d.sunday_opd ? "Open" : "Closed"}</td>
                <td className="px-3 py-3">
                  <span className={cn("inline-flex h-7 items-center rounded-full px-3 text-xs font-medium", d.is_active ? "bg-[#dcead0] text-[#2c5519]" : "bg-[#ececea] text-[#585a55]")}>
                    {d.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="rt-end px-4 py-3 text-right"><DepartmentEdit dept={d} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
