import type { Metadata } from "next";
import { formatInTimeZone } from "date-fns-tz";
import { CalendarCheck2, CalendarX2, CircleCheckBig, PhoneCall, Siren, Sparkles, Timer, UserX } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ReportCharts } from "@/components/report-charts";
import { ReportRange } from "@/components/report-range";
import { StatTile } from "@/components/stat-tile";
import { duration } from "@/lib/calls";
import { daysBetween, parseRange, pct, type ReportSummary } from "@/lib/report";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { TZ, dateAtNoonIST, todayIST } from "@/lib/time";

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
      <div className="w-full">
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
  const tiles: { label: string; value: string; sub?: string; icon: React.ElementType; tone?: "asha" | "alert" }[] = [
    { label: "Booked by Asha", value: `${pct(r.by_ai, r.total)}%`, sub: `${r.by_ai} of ${r.total} bookings`, icon: Sparkles, tone: "asha" },
    { label: "Total bookings", value: String(r.total), sub: "by appointment date", icon: CalendarCheck2 },
    { label: "Completed", value: String(r.completed), sub: r.total ? `${pct(r.completed, attended)}% of kept bookings` : "nothing yet", icon: CircleCheckBig },
    { label: "No-show rate", value: `${pct(r.no_shows, attended)}%`, sub: `${r.no_shows} no-shows`, icon: UserX },
    { label: "Cancellations", value: String(r.cancelled), sub: r.total ? `${pct(r.cancelled, r.total)}% of bookings` : "none", icon: CalendarX2 },
    { label: "Calls handled", value: String(r.calls), sub: "answered by Asha", icon: PhoneCall },
    { label: "Average call", value: r.calls ? duration(r.avg_call_sec) : "—", sub: r.calls ? "minutes:seconds" : "no calls yet", icon: Timer },
    { label: "Emergencies detected", value: String(r.emergencies), sub: r.emergencies ? "review these calls" : "none in this range", icon: Siren, tone: r.emergencies > 0 ? "alert" : undefined },
  ];

  return (
    <div className="w-full">
      <PageHeader title="Reports" description={`${fmt(from)} – ${fmt(to)} · ${daysBetween(from, to) + 1} days, by appointment date`} />
      <ReportRange from={from} to={to} today={todayIST()} />

      <div className="mb-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {tiles.map((t) => (
          <StatTile key={t.label} label={t.label} value={t.value} note={t.sub} icon={t.icon} tone={t.tone} />
        ))}
      </div>

      <ReportCharts data={r} from={from} to={to} />
    </div>
  );
}
