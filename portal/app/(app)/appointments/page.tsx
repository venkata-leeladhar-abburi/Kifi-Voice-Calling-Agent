import type { Metadata } from "next";
import Link from "next/link";
import { formatInTimeZone } from "date-fns-tz";
import { AppointmentFilters } from "@/components/appointment-filters";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { PhoneReveal } from "@/components/phone-reveal";
import { SourceBadge, StatusBadge } from "@/components/status-badge";
import { appointmentsQuery, parseApptFilters } from "@/lib/appointment-query";
import { patientLine, type Appointment } from "@/lib/appointments";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { TZ, dateAtNoonIST, todayIST } from "@/lib/time";

export const metadata: Metadata = { title: "Appointments" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff();
  const raw = await searchParams;
  const f = parseApptFilters(raw);
  const supabase = await createClient();
  const start = (f.page - 1) * PAGE_SIZE;

  const [list, depts, docs] = await Promise.all([
    appointmentsQuery(supabase, f, { count: true }).range(start, start + PAGE_SIZE - 1),
    supabase.from("departments").select("code, name").order("sort_order").order("name"),
    supabase.from("doctors").select("id, full_name, department_code").order("full_name"),
  ]);
  const rows = (list.data ?? []) as unknown as Appointment[];
  const total = list.count ?? 0;

  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) if (typeof v === "string" && k !== "page") params[k] = v;
  const exportHref = `/api/export/appointments?${new URLSearchParams(params).toString()}`;
  const fmtDay = (d: string) => formatInTimeZone(dateAtNoonIST(d), TZ, "EEE, d MMM");

  return (
    <div className="w-full">
      <PageHeader title="Appointments" description="Every booking from Asha, reception and walk-ins." />
      <AppointmentFilters
        key={f.q}
        today={todayIST()}
        from={f.from}
        to={f.to}
        allDates={f.allDates}
        departments={depts.data ?? []}
        doctors={docs.data ?? []}
        exportHref={exportHref}
      />

      {f.allDates ? (
        <p className="mb-3 text-sm text-muted-foreground">Searching all dates for “{f.q}”. Pick dates above to narrow it down.</p>
      ) : null}
      {list.error ? (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{list.error.message}</p>
      ) : rows.length === 0 ? (
        <div className="rounded-[20px] bg-card px-6 py-16 text-center">
          <p className="font-medium">No appointments match.</p>
          <p className="mt-1 text-sm text-muted-foreground">Try a wider date range or fewer filters.</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-[20px] bg-card">
            <table className="rtable w-full text-sm">
              <caption className="sr-only">Appointments</caption>
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th scope="col" className="px-4 py-3 font-medium">When</th>
                  <th scope="col" className="px-3 py-3 font-medium">Code</th>
                  <th scope="col" className="px-3 py-3 font-medium">Patient</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium lg:table-cell">Doctor</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium xl:table-cell">Phone</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium md:table-cell">Source</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((a) => (
                  <tr key={a.id} className="hover:bg-secondary/40">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-medium tabular-nums">{a.time_label}</span>
                      <span className="block text-xs text-muted-foreground">{fmtDay(a.appt_date)}</span>
                    </td>
                    <td data-label="Booking code" className="px-3 py-3">
                      <Link href={`/appointments/${a.id}`} className="font-mono text-[13px] font-semibold tabular-nums hover:text-primary hover:underline">
                        {a.booking_code}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <Link href={`/appointments/${a.id}`} className="font-medium hover:text-primary hover:underline">{a.patient_name}</Link>
                      <span className="block text-xs text-muted-foreground">{patientLine(a)}</span>
                    </td>
                    <td className="rt-show hidden px-3 py-3 lg:table-cell">
                      {a.doctor_name}
                      <span className="block text-xs text-muted-foreground">{a.department_name}</span>
                    </td>
                    <td data-label="Phone" className="rt-show hidden px-3 py-3 xl:table-cell"><PhoneReveal phone={a.phone} /></td>
                    <td className="hidden px-3 py-3 md:table-cell"><SourceBadge source={a.source} /></td>
                    <td className="rt-end px-4 py-3"><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={f.page} pageSize={PAGE_SIZE} total={total} basePath="/appointments" params={params} />
        </>
      )}
    </div>
  );
}
