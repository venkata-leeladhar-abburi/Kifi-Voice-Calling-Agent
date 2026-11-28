import type { Metadata } from "next";
import { formatInTimeZone } from "date-fns-tz";
import { Siren } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ReportCharts } from "@/components/report-charts";
import { ReportRange } from "@/components/report-range";
import { duration } from "@/lib/calls";
import { daysBetween, parseRange, pct, type ReportSummary } from "@/lib/report";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { TZ, dateAtNoonIST, todayIST } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Reports" };
export const dynamic = "force-dynamic";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  await requireStaff();
  const { from, to } = parseRange(await searchParams);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("report_summary", { p_from: from, p_to: to });
  const fmt = (d: string) => formatInTimeZone(dateAtNoonIST(d), TZ, "d MMM yyyy");

  if (error || !data) {
    const missing = error && /report_summary|function/i.test(error.message);
    return (
      <div className="mx-auto max-w-6xl">
        <PageHeader title="Reports" />
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {missing
            ? "The reports function isn't in the database yet. Run supabase/migrations/005_portal.sql in Supabase → SQL Editor, then refresh."
            : `Couldn't load the report: ${error?.message ?? "no data"}`}
        </p>
      </div>
    );
  }

  const r = data as ReportSummary;
  const attended = r.total - r.cancelled;
  const tiles: { label: string; value: string; sub?: string; alert?: boolean }[] = [
    { label: "Total bookings", value: String(r.total) },
    { label: "Booked by Asha", value: `${pct(r.by_ai, r.total)}%`, sub: `${r.by_ai} of ${r.total}` },
    { label: "Completed", value: String(r.completed), sub: r.total ? `${pct(r.completed, attended)}% of kept bookings` : undefined },
    { label: "No-show rate", value: `${pct(r.no_shows, attended)}%`, sub: `${r.no_shows} no-shows` },
    { label: "Cancellations", value: String(r.cancelled), sub: r.total ? `${pct(r.cancelled, r.total)}% of bookings` : undefined },
    { label: "Calls handled", value: String(r.calls) },
    { label: "Average call", value: r.calls ? duration(r.avg_call_sec) : "—", sub: r.calls ? "minutes:seconds" : undefined },
    { label: "Emergencies detected", value: String(r.emergencies), alert: r.emergencies > 0 },
  ];

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Reports" description={`${fmt(from)} – ${fmt(to)} · ${daysBetween(from, to) + 1} days, by appointment date`} />
      <ReportRange from={from} to={to} today={todayIST()} />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className={cn("rounded-xl border bg-card p-4", t.alert && "border-red-200 bg-red-50")}>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              {t.alert ? <Siren className="size-4 text-red-600" aria-hidden /> : null}
              {t.label}
            </p>
            <p className="mt-1 text-3xl font-semibold tracking-tight">{t.value}</p>
            {t.sub ? <p className="mt-0.5 text-xs text-muted-foreground">{t.sub}</p> : null}
          </div>
        ))}
      </div>

      <ReportCharts data={r} from={from} to={to} />
    </div>
  );
}
