import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck2, ChevronRight, PhoneCall, Siren, Timer } from "lucide-react";
import { CallDrawer } from "@/components/call-drawer";
import { CallFilters } from "@/components/call-filters";
import { OutcomeBadge } from "@/components/outcome-badge";
import { StatTile } from "@/components/stat-tile";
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
const LIST_COLS = "id, rasen_call_id, direction, agent_name, phone, started_at, ended_at, duration_seconds, status, outcome, summary, appointment_id, appointments(id, booking_code)";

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

  const [list, selected, emergencies, stats] = await Promise.all([
    query.order("started_at", { ascending: false }).range(start, start + PAGE_SIZE - 1),
    sp.call && UUID.test(sp.call)
      ? supabase.from("call_logs").select(`${LIST_COLS}, summary, transcript, recording_url${staff.role === "admin" ? ", raw" : ""}`).eq("id", sp.call).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("call_logs").select("id", { count: "exact", head: true }).eq("outcome", "emergency")
      .gte("started_at", `${from}T00:00:00+05:30`).lt("started_at", `${addDays(to, 1)}T00:00:00+05:30`),
    supabase.from("call_logs").select("outcome, duration_seconds")
      .gte("started_at", `${from}T00:00:00+05:30`).lt("started_at", `${addDays(to, 1)}T00:00:00+05:30`).limit(1000),
  ]);
  const rows = (list.data ?? []) as unknown as Call[];
  const all = stats.data ?? [];
  const timed = all.filter((c) => (c.duration_seconds ?? 0) > 0);
  const tiles = [
    { label: "Calls handled", value: String(all.length), note: "in this period", icon: PhoneCall },
    { label: "Booked a visit", value: String(all.filter((c) => c.outcome === "booked").length), note: `${all.length ? Math.round((all.filter((c) => c.outcome === "booked").length / all.length) * 100) : 0}% of calls`, icon: CalendarCheck2 },
    { label: "Average length", value: timed.length ? duration(Math.round(timed.reduce((n, c) => n + (c.duration_seconds ?? 0), 0) / timed.length)) : "—", note: "minutes:seconds", icon: Timer },
    { label: "Emergencies", value: String(emergencies.count ?? 0), note: emergencies.count ? "check these first" : "none detected", icon: Siren, alert: !!emergencies.count },
  ];
  const params: Record<string, string> = {};
  for (const k of ["from", "to", "outcome"]) if (sp[k]) params[k] = sp[k]!;
  const linkFor = (id: string) => `/calls?${new URLSearchParams({ ...params, ...(page > 1 ? { page: String(page) } : {}), call: id }).toString()}`;

  return (
    <div className="w-full">
      <PageHeader
        title="Calls"
        description="Every call Asha handled. Click a call for its summary, transcript and recording."
      />
      <div className="mb-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {tiles.map((t, i) => (
          <StatTile key={t.label} label={t.label} value={t.value} note={t.note} icon={t.icon} tone={i === 0 ? "asha" : t.alert ? "alert" : "default"} />
        ))}
      </div>
      <CallFilters from={from} to={to} />

      {list.error ? (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{list.error.message}</p>
      ) : rows.length === 0 ? (
        <div className="rounded-[20px] bg-card px-6 py-16 text-center">
          <p className="font-medium">No calls in this period.</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Calls appear here once Rasen&apos;s webhook sends call reports to Supabase (Rasen → Developers → Webhooks → the rasen-webhook URL).
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-[20px] bg-card">
            <table className="rtable w-full text-sm">
              <caption className="sr-only">Calls</caption>
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th scope="col" className="px-5 py-4 font-medium">Time</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium sm:table-cell">Direction</th>
                  <th scope="col" className="px-3 py-3 font-medium">Phone</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Length</th>
                  <th scope="col" className="px-3 py-3 font-medium">Outcome</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium lg:table-cell">Summary</th>
                  <th scope="col" className="hidden px-3 py-3 font-medium md:table-cell">Booking</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((c) => (
                  <tr key={c.id} className={cn("transition-colors hover:bg-[var(--tile)]", c.outcome === "emergency" && "bg-[#fdf0ef] hover:bg-[#fae3e1]")}>
                    <td className="px-5 py-4 font-medium whitespace-nowrap tabular-nums">
                      {c.started_at ? formatStampIST(c.started_at) : "Unknown time"}
                    </td>
                    <td className="hidden px-3 py-3 capitalize text-muted-foreground sm:table-cell">{c.direction ?? "—"}</td>
                    <td data-label="Phone" className="px-3 py-3 tabular-nums text-muted-foreground">{c.phone ? maskPhone(c.phone) : "—"}</td>
                    <td data-label="Length" className="px-3 py-3 text-right tabular-nums">{duration(c.duration_seconds)}</td>
                    <td className="rt-end px-3 py-3"><OutcomeBadge outcome={c.outcome} /></td>
                    <td className="rt-show hidden max-w-[340px] px-3 py-3 lg:table-cell">
                      <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">{c.summary || "No summary"}</p>
                    </td>
                    <td data-label="Booking" className="rt-show hidden px-3 py-3 md:table-cell">
                      {c.appointments ? (
                        <Link href={`/appointments/${c.appointments.id}`} className="font-mono text-[13px] font-semibold hover:text-primary hover:underline">{c.appointments.booking_code}</Link>
                      ) : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={linkFor(c.id)}
                        scroll={false}
                        className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--forest)] px-4 text-sm font-medium whitespace-nowrap text-white md:h-9 md:w-auto transition-colors hover:bg-[#1b3113] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                        aria-label={`View call details${c.started_at ? `, ${formatStampIST(c.started_at)}` : ""}`}
                      >
                        View call <ChevronRight className="size-4" aria-hidden />
                      </Link>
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
