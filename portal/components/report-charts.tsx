"use client";

import { useEffect, useState } from "react";
import { formatInTimeZone } from "date-fns-tz";
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { OUTCOME_LABEL } from "@/lib/calls";
import { fillDays, hourLabel, pct, type ReportSummary } from "@/lib/report";
import { TZ, dateAtNoonIST } from "@/lib/time";
import { cn } from "@/lib/utils";

// Sage palette, validated with the dataviz checker on the #fafafa card (all pairs pass lightness, chroma, colour-blind
// separation and the normal-vision floor). Gold sits under 3:1 on the card, so the legend carries values and every
// chart has a Table view.
const SERIES = {
  ai: { color: "#3f7a2a", label: "Asha (AI)" },
  reception: { color: "#a05ca8", label: "Reception" },
  walk_in: { color: "#c8901a", label: "Walk-in" },
} as const;
const SINGLE = "#6f8f57";
const PEAK = "#0d1f08";
const INK = { primary: "#141513", secondary: "#4a4c48", muted: "#676964", grid: "#e7e7e4", surface: "#fafafa", track: "#f1f1f0" };
const AXIS_TICK = { fill: INK.muted, fontSize: 13 };

const shortDay = (d: string) => formatInTimeZone(dateAtNoonIST(d), TZ, "d MMM");
const longDay = (d: string) => formatInTimeZone(dateAtNoonIST(d), TZ, "EEE, d MMM");

export function ReportCharts({ data, from, to }: { data: ReportSummary; from: string; to: string }) {
  const days = fillDays(data.per_day, from, to);
  const depts = [...data.by_department].sort((a, b) => b.total - a.total);
  const noShowRates = data.by_department
    .filter((d) => d.total > 0)
    .map((d) => ({ department: d.department, rate: pct(d.no_shows, d.total), no_shows: d.no_shows, total: d.total }))
    .sort((a, b) => b.rate - a.rate);
  const outcomes = [...data.calls_by_outcome]
    .map((o) => ({ ...o, label: OUTCOME_LABEL[o.outcome] ?? o.outcome.replace(/_/g, " ") }))
    .sort((a, b) => b.total - a.total);
  const hourMap = new Map(data.by_hour.map((h) => [h.hour, h.total]));
  const hoursPresent = data.by_hour.map((h) => h.hour);
  const firstHour = Math.min(8, ...hoursPresent);
  const lastHour = Math.max(20, ...hoursPresent);
  const hours = Array.from({ length: lastHour - firstHour + 1 }, (_, i) => {
    const h = firstHour + i;
    return { hour: h, label: hourLabel(h), short: `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? "a" : "p"}`, total: hourMap.get(h) ?? 0 };
  });
  const peakHour = Math.max(0, ...hours.map((h) => h.total));
  const totals = { ai: sum(days, "ai"), reception: sum(days, "reception"), walk_in: sum(days, "walk_in") };
  const narrow = useNarrow();

  return (
    <div className="grid gap-5">
      <ChartCard
        title="Bookings per day"
        description="By who made the booking. Rescheduled bookings count once."
        empty={data.total === 0}
        legend={(Object.keys(SERIES) as (keyof typeof SERIES)[]).map((k) => ({ color: SERIES[k].color, label: SERIES[k].label, value: totals[k] }))}
        table={{
          head: ["Day", SERIES.ai.label, SERIES.reception.label, SERIES.walk_in.label],
          rows: days.filter((d) => d.ai + d.reception + d.walk_in > 0).map((d) => [longDay(d.day), d.ai, d.reception, d.walk_in]),
        }}
      >
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={days} margin={{ top: 8, right: 16, bottom: 0, left: -8 }}>
            <CartesianGrid vertical={false} stroke={INK.grid} />
            <XAxis dataKey="day" tickFormatter={shortDay} tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: INK.grid }} minTickGap={28} />
            <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} width={40} />
            <Tooltip
              cursor={{ stroke: INK.muted, strokeWidth: 1 }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <TipBox title={longDay(String(label))} rows={payload.map((p) => ({ color: String(p.color), label: SERIES[p.dataKey as keyof typeof SERIES].label, value: Number(p.value) }))} />
                ) : null
              }
            />
            {(Object.keys(SERIES) as (keyof typeof SERIES)[]).map((k) => (
              <Line
                key={k}
                type="monotone"
                dataKey={k}
                stroke={SERIES[k].color}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                dot={days.length <= 14 ? { r: 4.5, fill: SERIES[k].color, stroke: INK.surface, strokeWidth: 2 } : false}
                activeDot={{ r: 6, fill: SERIES[k].color, stroke: INK.surface, strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid gap-5 xl:grid-cols-2">
        <ChartCard
          title="Bookings by department"
          description="Where patients are going."
          empty={depts.length === 0}
          table={{ head: ["Department", "Bookings"], rows: depts.map((d) => [d.department, d.total]) }}
        >
          <HBar data={depts} dataKey="total" nameKey="department" format={(v) => String(v)} tipLabel="Bookings" />
        </ChartCard>

        <ChartCard
          title="No-show rate by department"
          description="Share of each department's bookings where the patient didn't come."
          empty={noShowRates.length === 0}
          table={{ head: ["Department", "No-show rate", "No-shows", "Bookings"], rows: noShowRates.map((d) => [d.department, `${d.rate}%`, d.no_shows, d.total]) }}
        >
          <HBar
            data={noShowRates}
            dataKey="rate"
            nameKey="department"
            format={(v) => `${v}%`}
            tipLabel="No-show rate"
            extra={(row) => `${row.no_shows} of ${row.total} bookings`}
          />
        </ChartCard>

        <ChartCard
          title="Calls by outcome"
          description="What happened on each call Asha handled."
          empty={outcomes.length === 0}
          emptyText="No calls in this range. Calls appear once Rasen's webhook is connected."
          table={{ head: ["Outcome", "Calls"], rows: outcomes.map((o) => [o.label, o.total]) }}
        >
          <HBar data={outcomes} dataKey="total" nameKey="label" format={(v) => String(v)} tipLabel="Calls" />
        </ChartCard>

        <ChartCard
          title="Busiest hours"
          description="Appointments by start time. The busiest hour is labelled."
          empty={data.by_hour.length === 0}
          table={{ head: ["Hour", "Appointments"], rows: hours.filter((h) => h.total > 0).map((h) => [h.label, h.total]) }}
        >
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={hours} margin={{ top: 26, right: 8, bottom: 0, left: -8 }} barCategoryGap={4}>
              <CartesianGrid vertical={false} stroke={INK.grid} />
              <XAxis dataKey="short" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: INK.grid }} interval={narrow ? 1 : 0} />
              <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} width={40} />
              <Tooltip
                cursor={{ fill: INK.track, radius: 8 } as object}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <TipBox title={String(payload[0].payload.label)} rows={[{ color: SINGLE, label: "Appointments", value: Number(payload[0].value) }]} />
                  ) : null
                }
              />
              <Bar dataKey="total" radius={[8, 8, 3, 3]} maxBarSize={30} isAnimationActive={false}>
                {hours.map((h) => (
                  <Cell key={h.hour} fill={peakHour && h.total === peakHour ? PEAK : SINGLE} />
                ))}
                <LabelList
                  dataKey="total"
                  position="top"
                  content={(p) => {
                    const v = Number(p.value);
                    if (!peakHour || v !== peakHour) return null;
                    return (
                      <text x={Number(p.x) + Number(p.width) / 2} y={Number(p.y) - 8} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK.primary}>
                        {v}
                      </text>
                    );
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}

/** True below 640px, so charts can give the plot more room on phones. */
function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639.98px)");
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return narrow;
}

function sum<T extends Record<string, unknown>>(rows: T[], key: keyof T) {
  return rows.reduce((s, r) => s + Number(r[key] ?? 0), 0);
}

type Row = Record<string, string | number>;

/** Horizontal bars: thin (≤20px), 4px rounded end, value at the tip, names on the left. */
function HBar({
  data, dataKey, nameKey, format, tipLabel, extra,
}: { data: Row[]; dataKey: string; nameKey: string; format: (v: number) => string; tipLabel: string; extra?: (row: Row) => string }) {
  const narrow = useNarrow();
  const height = Math.max(130, data.length * 44 + 16);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 52, bottom: 4, left: 4 }} barCategoryGap={10}>
        <XAxis type="number" hide domain={[0, "dataMax"]} />
        <YAxis type="category" dataKey={nameKey} tick={{ fill: INK.secondary, fontSize: narrow ? 12 : 14 }} tickLine={false} axisLine={false} width={narrow ? 96 : 150} interval={0} />
        <Tooltip
          cursor={false}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const row = payload[0].payload as Row;
            return <TipBox title={String(row[nameKey])} rows={[{ color: SINGLE, label: tipLabel, value: format(Number(row[dataKey])) }]} note={extra?.(row)} />;
          }}
        />
        <Bar dataKey={dataKey} fill={SINGLE} radius={[3, 10, 10, 3]} maxBarSize={22} background={{ fill: INK.track, radius: 10 } as object} isAnimationActive={false}>
          <LabelList dataKey={dataKey} position="right" offset={10} formatter={(v) => format(Number(v))} style={{ fill: INK.primary, fontSize: 14, fontWeight: 600 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function TipBox({ title, rows, note }: { title: string; rows: { color: string; label: string; value: number | string }[]; note?: string }) {
  return (
    <div className="min-w-44 rounded-[14px] bg-white px-3.5 py-2.5 text-sm shadow-[0_12px_32px_-8px_rgb(20_21_19/0.22)] ring-1 ring-black/5">
      <p className="mb-1.5 font-semibold text-foreground">{title}</p>
      <ul className="grid gap-1">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-2">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: r.color }} aria-hidden />
            <span className="text-muted-foreground">{r.label}</span>
            <span className="ml-auto font-semibold text-foreground tabular-nums">{r.value}</span>
          </li>
        ))}
      </ul>
      {note ? <p className="mt-1.5 text-muted-foreground">{note}</p> : null}
    </div>
  );
}

function ChartCard({
  title, description, empty, emptyText = "Nothing in this range.", legend, table, children,
}: {
  title: string;
  description: string;
  empty: boolean;
  emptyText?: string;
  legend?: { color: string; label: string; value: number }[];
  table: { head: string[]; rows: (string | number)[][] };
  children: React.ReactNode;
}) {
  const [view, setView] = useState<"chart" | "table">("chart");
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <CardTitle>{title}</CardTitle>
          <CardDescription className="mt-1">{description}</CardDescription>
        </div>
        {empty ? null : (
          <div className="inline-flex shrink-0 rounded-full bg-[var(--tile)] p-1 text-sm" role="group" aria-label={`${title} view`}>
            {(["chart", "table"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={cn("h-8 rounded-full px-3.5 font-medium capitalize transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40", view === v ? "bg-[var(--forest)] text-white" : "text-muted-foreground hover:text-foreground")}
              >
                {v}
              </button>
            ))}
          </div>
        )}
      </CardHeader>
      <CardContent>
        {empty ? (
          <p className="flex h-44 items-center justify-center rounded-2xl bg-[var(--tile)] px-6 text-center text-base text-muted-foreground">{emptyText}</p>
        ) : view === "table" ? (
          <div className="max-h-80 overflow-auto rounded-2xl bg-white">
            <table className="w-full text-sm">
              <caption className="sr-only">{title}</caption>
              <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground">
                <tr className="border-b">{table.head.map((h, i) => <th key={h} scope="col" className={cn("px-3 py-2 font-medium", i > 0 && "text-right")}>{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y">
                {table.rows.map((r, i) => (
                  <tr key={i}>{r.map((c, j) => <td key={j} className={cn("px-3 py-2", j > 0 && "text-right tabular-nums")}>{c}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <>
            {legend ? (
              <ul className="mb-4 flex flex-wrap gap-2" aria-label="Legend">
                {legend.map((l) => (
                  <li key={l.label} className="flex items-center gap-2 rounded-full bg-[var(--tile)] py-1.5 pr-3.5 pl-3 text-sm">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: l.color }} aria-hidden />
                    <span className="text-muted-foreground">{l.label}</span>
                    <span className="font-semibold text-foreground tabular-nums">{l.value}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            <div role="img" aria-label={`${title} chart. Switch to Table for the numbers.`}>{children}</div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
