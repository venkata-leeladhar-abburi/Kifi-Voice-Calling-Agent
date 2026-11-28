import type { Metadata } from "next";
import Link from "next/link";
import { CallDrawer } from "@/components/call-drawer";
import { CallFilters } from "@/components/call-filters";
import { OutcomeBadge } from "@/components/outcome-badge";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { duration, type Call } from "@/lib/calls";
import { maskPhone } from "@/lib/phone";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { addDays, formatStampIST, todayIST } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Calls" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIST_COLS = "id, rasen_call_id, direction, agent_name, phone, started_at, ended_at, duration_seconds, status, outcome, appointment_id, appointments(id, booking_code)";

export default async function CallsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const staff = await requireStaff();
  const sp = await searchParams;
  const today = todayIST();
  let from = sp.from && DATE.test(sp.from) ? sp.from : addDays(today, -6);
  let to = sp.to && DATE.test(sp.to) ? sp.to : today;
  if (to < from) [from, to] = [to, from];
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const supabase = await createClient();

  let query = supabase
    .from("call_logs")
    .select(LIST_COLS, { count: "exact" })
    .gte("started_at", `${from}T00:00:00+05:30`)
    .lt("started_at", `${addDays(to, 1)}T00:00:00+05:30`);
  if (sp.outcome && sp.outcome !== "all") query = query.eq("outcome", sp.outcome);
  const start = (page - 1) * PAGE_SIZE;

  const [list, selected, emergencies] = await Promise.all([
    query.order("started_at", { ascending: false }).range(start, start + PAGE_SIZE - 1),
    sp.call && UUID.test(sp.call)
      ? supabase.from("call_logs").select(`${LIST_COLS}, summary, transcript, recording_url${staff.role === "admin" ? ", raw" : ""}`).eq("id", sp.call).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("call_logs").select("id", { count: "exact", head: true }).eq("outcome", "emergency")
      .gte("started_at", `${from}T00:00:00+05:30`).lt("started_at", `${addDays(to, 1)}T00:00:00+05:30`),
  ]);
  const rows = (list.data ?? []) as unknown as Call[];
  const params: Record<string, string> = {};
  for (const k of ["from", "to", "outcome"]) if (sp[k]) params[k] = sp[k]!;
  const linkFor = (id: string) => `/calls?${new URLSearchParams({ ...params, ...(page > 1 ? { page: String(page) } : {}), call: id }).toString()}`;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Calls"
        description="Every call Asha handled. Click a call for its summary, transcript and recording."
        actions={emergencies.count ? (
          <span className="rounded-full bg-red-600 px-3 py-1 text-sm font-medium text-white">{emergencies.count} emergency {emergencies.count === 1 ? "call" : "calls"}</span>
        ) : undefined}
      />
      <CallFilters from={from} to={to} />

      {list.error ? (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{list.error.message}</p>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card px-6 py-16 text-center">
          <p className="font-medium">No calls in this period.</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Calls appear here once Rasen&apos;s webhook sends call reports to Supabase (Rasen → Developers → Webhooks → the rasen-webhook URL).
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-sm">
              <caption className="sr-only">Calls</caption>
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th scope="col" className="px-4 py-3 font-medium">Time</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium sm:table-cell">Direction</th>
                  <th scope="col" className="px-3 py-3 font-medium">Phone</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Length</th>
                  <th scope="col" className="px-3 py-3 font-medium">Outcome</th>
                  <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">Booking</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((c) => (
                  <tr key={c.id} className={cn("hover:bg-secondary/40", c.outcome === "emergency" && "bg-red-50 hover:bg-red-100/70")}>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Link href={linkFor(c.id)} scroll={false} className="font-medium tabular-nums hover:text-primary hover:underline">
                        {c.started_at ? formatStampIST(c.started_at) : "Unknown time"}
                      </Link>
                    </td>
                    <td className="hidden px-3 py-3 capitalize text-muted-foreground sm:table-cell">{c.direction ?? "—"}</td>
                    <td className="px-3 py-3 tabular-nums text-muted-foreground">{c.phone ? maskPhone(c.phone) : "—"}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{duration(c.duration_seconds)}</td>
                    <td className="px-3 py-3"><OutcomeBadge outcome={c.outcome} /></td>
                    <td className="hidden px-4 py-3 md:table-cell">
                      {c.appointments ? (
                        <Link href={`/appointments/${c.appointments.id}`} className="font-mono text-[13px] font-semibold hover:text-primary hover:underline">{c.appointments.booking_code}</Link>
                      ) : <span className="text-muted-foreground">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} total={list.count ?? 0} basePath="/calls" params={params} />
        </>
      )}
      <CallDrawer call={(selected.data as unknown as Call) ?? null} showRaw={staff.role === "admin"} />
    </div>
  );
}
