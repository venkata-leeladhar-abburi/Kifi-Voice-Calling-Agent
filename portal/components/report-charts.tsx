"use client";

import { useState } from "react";
import { formatInTimeZone } from "date-fns-tz";
import {
  Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { OUTCOME_LABEL } from "@/lib/calls";
import { fillDays, hourLabel, pct, type ReportSummary } from "@/lib/report";
import { TZ, dateAtNoonIST } from "@/lib/time";
import { cn } from "@/lib/utils";

// Validated with the dataviz palette checker (light surface, all pairs): lightness, chroma, colour-blind separation, contrast.
const SERIES = {
  ai: { color: "#0d9488", label: "Asha (AI)" },
  reception: { color: "#6250d6", label: "Reception" },
  walk_in: { color: "#eb6834", label: "Walk-in" },
} as const;
const SINGLE = "#0d9488";
const INK = { primary: "#0f172a", secondary: "#475569", muted: "#64748b", grid: "#e2e8f0", surface: "#ffffff" };
const AXIS_TICK = { fill: INK.muted, fontSize: 12 };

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

  return (
    <div className="grid gap-6">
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
        <ResponsiveContainer width="100%" height={280}>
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
                type="linear"
                dataKey={k}
                stroke={SERIES[k].color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                dot={days.length <= 14 ? { r: 4, fill: SERIES[k].color, stroke: INK.surface, strokeWidth: 2 } : false}
                activeDot={{ r: 5, fill: SERIES[k].color, stroke: INK.surface, strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid gap-6 xl:grid-cols-2">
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
            <BarChart data={hours} margin={{ top: 22, right: 8, bottom: 0, left: -8 }} barCategoryGap={2}>
              <CartesianGrid vertical={false} stroke={INK.grid} />
              <XAxis dataKey="short" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: INK.grid }} interval={0} />
              <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} width={40} />
              <Tooltip
                cursor={{ fill: "#f1f5f9" }}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <TipBox title={String(payload[0].payload.label)} rows={[{ color: SINGLE, label: "Appointments", value: Number(payload[0].value) }]} />
                  ) : null
                }
              />
              <Bar dataKey="total" fill={SINGLE} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}>
                <LabelList
                  dataKey="total"
                  position="top"
                  content={(p) => {
                    const v = Number(p.value);
                    if (!peakHour || v !== peakHour) return null;
                    return (
                      <text x={Number(p.x) + Number(p.width) / 2} y={Number(p.y) - 6} textAnchor="middle" fontSize={12} fontWeight={600} fill={INK.primary}>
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

function sum<T extends Record<string, unknown>>(rows: T[], key: keyof T) {
  return rows.reduce((s, r) => s + Number(r[key] ?? 0), 0);
}

type Row = Record<string, string | number>;

/** Horizontal bars: thin (≤20px), 4px rounded end, value at the tip, names on the left. */
function HBar({
  data, dataKey, nameKey, format, tipLabel, extra,
}: { data: Row[]; dataKey: string; nameKey: string; format: (v: number) => string; tipLabel: string; extra?: (row: Row) => string }) {
  const height = Math.max(120, data.length * 34 + 16);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 48, bottom: 4, left: 4 }} barCategoryGap={2}>
        <XAxis type="number" hide domain={[0, "dataMax"]} />
        <YAxis type="category" dataKey={nameKey} tick={{ fill: INK.secondary, fontSize: 12 }} tickLine={false} axisLine={{ stroke: INK.grid }} width={150} interval={0} />
        <Tooltip
          cursor={{ fill: "#f1f5f9" }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const row = payload[0].payload as Row;
            return <TipBox title={String(row[nameKey])} rows={[{ color: SINGLE, label: tipLabel, value: format(Number(row[dataKey])) }]} note={extra?.(row)} />;
          }}
        />
        <Bar dataKey={dataKey} fill={SINGLE} radius={[0, 4, 4, 0]} maxBarSize={20} isAnimationActive={false}>
          <LabelList dataKey={dataKey} position="right" offset={6} formatter={(v) => format(Number(v))} style={{ fill: INK.primary, fontSize: 12, fontWeight: 500 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function TipBox({ title, rows, note }: { title: string; rows: { color: string; label: string; value: number | string }[]; note?: string }) {
  return (
    <div className="min-w-40 rounded-lg border bg-white px-3 py-2 text-xs shadow-md">
      <p className="mb-1.5 font-medium text-foreground">{title}</p>
      <ul className="grid gap-1">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-2">
            <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: r.color }} aria-hidden />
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
          <div className="inline-flex shrink-0 rounded-lg border p-0.5 text-xs" role="group" aria-label={`${title} view`}>
            {(["chart", "table"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={cn("h-7 rounded-md px-2.5 font-medium capitalize outline-none focus-visible:ring-3 focus-visible:ring-ring/40", view === v ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {v}
              </button>
            ))}
          </div>
        )}
      </CardHeader>
      <CardContent>
        {empty ? (
          <p className="flex h-40 items-center justify-center rounded-lg border border-dashed px-6 text-center text-sm text-muted-foreground">{emptyText}</p>
        ) : view === "table" ? (
          <div className="max-h-80 overflow-auto rounded-lg border">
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
              <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-label="Legend">
                {legend.map((l) => (
                  <li key={l.label} className="flex items-center gap-2">
                    <span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: l.color }} aria-hidden />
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
