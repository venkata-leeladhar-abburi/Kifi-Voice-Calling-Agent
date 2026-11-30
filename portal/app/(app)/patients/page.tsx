import type { Metadata } from "next";
import Link from "next/link";
import { PauseCircle } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { SearchBox } from "@/components/search-box";
import { formatPhone } from "@/lib/phone";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { formatStampIST, todayIST } from "@/lib/time";

export const metadata: Metadata = { title: "Patients" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

type Row = {
  id: string; phone: string; full_name: string | null; no_show_count: number; booking_paused: boolean; created_at: string;
  total: { count: number }[]; upcoming: { count: number }[]; latest: { patient_name: string }[];
};

export default async function PatientsPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireStaff();
  const { q: rawQ = "", page: rawPage } = await searchParams;
  const q = rawQ.trim().slice(0, 60);
  const page = Math.max(1, parseInt(rawPage ?? "1", 10) || 1);
  const supabase = await createClient();

  let query = supabase
    .from("patients")
    .select(
      "id, phone, full_name, no_show_count, booking_paused, created_at, total:appointments(count), upcoming:appointments(count), latest:appointments(patient_name)",
      { count: "exact" },
    )
    .gte("upcoming.appt_date", todayIST())
    .in("upcoming.status", ["booked", "confirmed"])
    .order("created_at", { referencedTable: "latest", ascending: false })
    .limit(1, { referencedTable: "latest" });

  const digits = q.replace(/\D/g, "");
  if (q && digits.length >= 4 && digits.length === q.replace(/[\s+()-]/g, "").length) {
    query = query.ilike("phone", `%${digits.length > 10 ? digits.slice(-10) : digits}%`);
  } else if (q) {
    query = query.ilike("full_name", `%${q.replace(/[%_,()]/g, " ").trim()}%`);
  }
  const start = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await query.order("created_at", { ascending: false }).range(start, start + PAGE_SIZE - 1);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <div className="w-full">
      <PageHeader title="Patients" description="One record per mobile number. Family members booked on the same number share it." />
      <div className="mb-5"><SearchBox placeholder="Phone number or name, then Enter" /></div>
      {error ? (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error.message}</p>
      ) : rows.length === 0 ? (
        <div className="rounded-[20px] bg-card px-6 py-16 text-center">
          <p className="font-medium">{q ? `No patients match “${q}”.` : "No patients yet."}</p>
          {q ? <p className="mt-1 text-sm text-muted-foreground">Names only match the account holder. Try the phone number.</p> : null}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-[20px] bg-card">
            <table className="rtable w-full text-sm">
              <caption className="sr-only">Patients</caption>
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th scope="col" className="px-4 py-3 font-medium">Phone</th>
                  <th scope="col" className="px-3 py-3 font-medium">Name</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Appointments</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Upcoming</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">No-shows</th>
                  <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">First seen</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((p) => (
                  <tr key={p.id} className="hover:bg-secondary/40">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Link href={`/patients/${p.id}`} className="font-medium tabular-nums hover:text-primary hover:underline">{formatPhone(p.phone)}</Link>
                    </td>
                    <td className="px-3 py-3">
                      <Link href={`/patients/${p.id}`} className="hover:text-primary hover:underline">
                        {p.full_name ?? p.latest[0]?.patient_name ?? "—"}
                      </Link>
                      {p.booking_paused ? (
                        <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-600/25 ring-inset">
                          <PauseCircle className="size-3" /> Booking paused
                        </span>
                      ) : null}
                    </td>
                    <td data-label="Appointments" className="px-3 py-3 text-right tabular-nums">{p.total[0]?.count ?? 0}</td>
                    <td data-label="Upcoming" className="px-3 py-3 text-right tabular-nums">{p.upcoming[0]?.count || <span className="text-muted-foreground">0</span>}</td>
                    <td data-label="No-shows" className="px-3 py-3 text-right tabular-nums">{p.no_show_count ? <span className="font-medium text-red-700">{p.no_show_count}</span> : <span className="text-muted-foreground">0</span>}</td>
                    <td data-label="First seen" className="rt-show hidden px-4 py-3 text-muted-foreground md:table-cell">{formatStampIST(p.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} total={count ?? 0} basePath="/patients" params={q ? { q } : {}} />
        </>
      )}
    </div>
  );
}
