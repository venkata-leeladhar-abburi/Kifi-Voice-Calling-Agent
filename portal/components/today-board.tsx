"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CalendarCheck2, ChevronDown, Clock3, FilterX, Hourglass, PhoneCall, Sparkles, UserCheck, UserX,
} from "lucide-react";
import { AppointmentActions } from "@/components/appointment-actions";
import { useLiveUpdates, type LiveStatus } from "@/components/use-live-updates";
import { PhoneReveal } from "@/components/phone-reveal";
import { ReminderBadge, SourceBadge, StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SOURCE_LABEL, STATUS_LABEL, isWaiting, minutesOf, patientLine, type Appointment, type Source } from "@/lib/appointments";
import { nowMinutesIST } from "@/lib/time";
import { cn } from "@/lib/utils";

type Props = {
  rows: Appointment[];
  today: string;
  graceMinutes: number;
  bookingWindowDays: number;
  aiToday: number;
  callsToday: number;
  /** The dashboard above already shows these counts. */
  hideKpis?: boolean;
};

const SEEN = new Set(["arrived", "in_consultation", "completed"]);
const INACTIVE = new Set(["cancelled", "no_show"]);

// Status filter options. "upcoming" = booked or confirmed, not yet here.
const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "upcoming", label: "Not arrived yet" },
  { value: "waiting", label: "Waiting (late, within grace)" },
  { value: "seen", label: "Arrived or seen" },
  { value: "arrived", label: STATUS_LABEL.arrived },
  { value: "in_consultation", label: STATUS_LABEL.in_consultation },
  { value: "completed", label: STATUS_LABEL.completed },
  { value: "no_show", label: STATUS_LABEL.no_show },
  { value: "cancelled", label: STATUS_LABEL.cancelled },
];

export function TodayBoard({ rows, today, graceMinutes, bookingWindowDays, aiToday, callsToday, hideKpis = false }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [now, setNow] = useState<number | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const doctorNames = useMemo(() => new Map(rows.map((a) => [a.doctor_id, a.doctor_name])), [rows]);
  const { status: liveStatus, highlighted } = useLiveUpdates({ today, doctorNames });

  // Keep "Waiting" honest as the clock moves. The one-minute pull is a safety net if live updates drop.
  useEffect(() => {
    setNow(nowMinutesIST());
    const tick = setInterval(() => setNow(nowMinutesIST()), 30_000);
    const pull = setInterval(() => router.refresh(), 60_000);
    return () => {
      clearInterval(tick);
      clearInterval(pull);
    };
  }, [router]);

  const filters = {
    dept: params.get("dept") ?? "all",
    doctor: params.get("doctor") ?? "all",
    status: params.get("status") ?? "all",
    source: params.get("source") ?? "all",
  };
  const anyFilter = Object.values(filters).some((v) => v !== "all");

  function setFilter(key: keyof typeof filters, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value === "all") next.delete(key);
    else next.set(key, value);
    if (key === "dept") next.delete("doctor");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const waiting = (a: Appointment) => now !== null && isWaiting(a, now, today, graceMinutes);

  const kpis = useMemo(() => {
    const live = rows.filter((a) => a.status !== "cancelled");
    return {
      total: live.length,
      seen: rows.filter((a) => SEEN.has(a.status)).length,
      waiting: now === null ? null : rows.filter((a) => isWaiting(a, now, today, graceMinutes)).length,
      noShows: rows.filter((a) => a.status === "no_show").length,
    };
  }, [rows, now, today, graceMinutes]);

  // Filter options come from today's data, so every choice has results.
  const departments = useMemo(
    () => [...new Map(rows.map((a) => [a.department_code, a.department_name])).entries()].sort((a, b) => a[1].localeCompare(b[1])),
    [rows],
  );
  const doctors = useMemo(
    () =>
      [...new Map(rows.filter((a) => filters.dept === "all" || a.department_code === filters.dept).map((a) => [a.doctor_id, a.doctor_name])).entries()]
        .sort((a, b) => a[1].localeCompare(b[1])),
    [rows, filters.dept],
  );

  const filtered = rows.filter((a) => {
    if (filters.dept !== "all" && a.department_code !== filters.dept) return false;
    if (filters.doctor !== "all" && a.doctor_id !== filters.doctor) return false;
    if (filters.source !== "all" && a.source !== filters.source) return false;
    switch (filters.status) {
      case "all": return true;
      case "upcoming": return a.status === "booked" || a.status === "confirmed";
      case "waiting": return waiting(a);
      case "seen": return SEEN.has(a.status);
      default: return a.status === filters.status;
    }
  });

  const groups = useMemo(() => {
    const map = new Map<string, { name: string; dept: string; room: string | null; items: Appointment[] }>();
    for (const a of filtered) {
      if (!map.has(a.doctor_id)) map.set(a.doctor_id, { name: a.doctor_name, dept: a.department_name, room: a.room, items: [] });
      map.get(a.doctor_id)!.items.push(a);
    }
    for (const g of map.values()) g.items.sort((x, y) => minutesOf(x.start_time) - minutesOf(y.start_time));
    // Doctors with the earliest patient first
    return [...map.entries()].sort(([, a], [, b]) => minutesOf(a.items[0].start_time) - minutesOf(b.items[0].start_time));
  }, [filtered]);

  const toggle = (id: string) =>
    setCollapsed((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const tiles: { label: string; value: number | null; icon: React.ElementType; status?: string; tone?: string }[] = [
    { label: "Today's appointments", value: kpis.total, icon: CalendarCheck2, status: "all" },
    { label: "Arrived", value: kpis.seen, icon: UserCheck, status: "seen" },
    { label: "Waiting", value: kpis.waiting, icon: Hourglass, status: "waiting", tone: kpis.waiting ? "text-amber-700" : undefined },
    { label: "No-shows", value: kpis.noShows, icon: UserX, status: "no_show", tone: kpis.noShows ? "text-red-700" : undefined },
    { label: "Booked by Asha today", value: aiToday, icon: Sparkles },
    { label: "Calls today", value: callsToday, icon: PhoneCall },
  ];

  return (
    <div className="grid gap-6">
      {/* KPI tiles — the first four also filter the board */}
      <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6", hideKpis && "hidden")}>
        {tiles.map((t) => {
          const active = t.status !== undefined && t.status !== "all" && filters.status === t.status;
          const body = (
            <>
              <span className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
                {t.label}
                <t.icon className={cn("size-4 shrink-0", active ? "text-primary" : "text-muted-foreground/70")} aria-hidden />
              </span>
              <span className={cn("mt-1 block text-3xl font-semibold tabular-nums", t.tone)}>
                {t.value ?? <span className="inline-block h-8 w-8 animate-pulse rounded bg-muted align-middle" />}
              </span>
            </>
          );
          const cls = cn(
            "rounded-[20px] bg-card p-4 text-left shadow-xs transition-colors",
            active && "border-primary ring-2 ring-primary/15",
          );
          return t.status !== undefined ? (
            <button
              key={t.label}
              type="button"
              onClick={() => setFilter("status", active ? "all" : t.status!)}
              aria-pressed={active}
              className={cn(cls, "outline-none hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40")}
            >
              {body}
            </button>
          ) : (
            <div key={t.label} className={cls}>{body}</div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect label="Department" value={filters.dept} onChange={(v) => setFilter("dept", v)}
          options={[{ value: "all", label: "All departments" }, ...departments.map(([v, l]) => ({ value: v, label: l }))]} />
        <FilterSelect label="Doctor" value={filters.doctor} onChange={(v) => setFilter("doctor", v)}
          options={[{ value: "all", label: "All doctors" }, ...doctors.map(([v, l]) => ({ value: v, label: l }))]} />
        <FilterSelect label="Status" value={filters.status} onChange={(v) => setFilter("status", v)} options={STATUS_FILTERS} />
        <FilterSelect label="Source" value={filters.source} onChange={(v) => setFilter("source", v)}
          options={[{ value: "all", label: "All sources" }, ...(["voice_agent", "reception", "walk_in", "portal"] as Source[]).map((s) => ({ value: s, label: SOURCE_LABEL[s] }))]} />
        {anyFilter ? (
          <Button variant="ghost" onClick={() => router.replace(pathname, { scroll: false })}>
            <FilterX /> Clear filters
          </Button>
        ) : null}
        <span className="ml-auto flex items-center gap-3 text-sm text-muted-foreground tabular-nums">
          {filtered.length === rows.length ? `${rows.length} today` : `${filtered.length} of ${rows.length}`}
          <LiveIndicator status={liveStatus} />
        </span>
      </div>

      {/* Board */}
      {rows.length === 0 ? (
        <EmptyState title="No appointments yet today." body="Bookings from Asha and reception will appear here." />
      ) : groups.length === 0 ? (
        <EmptyState
          title="No appointments match these filters."
          body={<Button variant="outline" onClick={() => router.replace(pathname, { scroll: false })}>Clear filters</Button>}
        />
      ) : (
        <div className="grid gap-4">
          {groups.map(([doctorId, g]) => {
            const isCollapsed = collapsed.has(doctorId);
            const seen = g.items.filter((a) => SEEN.has(a.status)).length;
            return (
              <Card key={doctorId} className="gap-0 overflow-hidden rounded-[20px] border-0 py-0 shadow-none">
                <button
                  type="button"
                  onClick={() => toggle(doctorId)}
                  aria-expanded={!isCollapsed}
                  className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 border-b bg-secondary/50 px-4 py-3 text-left outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/40"
                >
                  <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", isCollapsed && "-rotate-90")} />
                  <span className="min-w-0 flex-1">
                    <span className="font-semibold">{g.name}</span>
                    <span className="ml-2 text-sm text-muted-foreground">
                      {g.dept}
                      {g.room ? ` · Room ${g.room}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm text-muted-foreground tabular-nums max-sm:basis-full max-sm:pl-7">
                    {g.items.length} {g.items.length === 1 ? "patient" : "patients"} · {seen} arrived
                  </span>
                </button>
                {isCollapsed ? null : (
                  <div className="overflow-x-auto">
                    <table className="rtable w-full text-sm">
                      <caption className="sr-only">Appointments with {g.name} today</caption>
                      <thead className="text-left text-xs text-muted-foreground">
                        <tr className="border-b">
                          <th scope="col" className="w-24 px-4 py-2 font-medium">Time</th>
                          <th scope="col" className="min-w-40 px-3 py-2 font-medium sm:min-w-52">Patient</th>
                          <th scope="col" className="hidden w-24 px-3 py-2 font-medium md:table-cell">Code</th>
                          <th scope="col" className="hidden w-36 px-3 py-2 font-medium xl:table-cell">Phone</th>
                          <th scope="col" className="hidden w-24 px-3 py-2 font-medium xl:table-cell">Source</th>
                          <th scope="col" className="w-36 px-3 py-2 font-medium">Status</th>
                          <th scope="col" className="px-4 py-2 text-right font-medium"><span className="sr-only">Actions</span></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {g.items.map((a) => {
                          const late = waiting(a);
                          const dim = INACTIVE.has(a.status);
                          return (
                            <tr
                              key={a.id}
                              className={cn(
                                "align-middle transition-colors hover:bg-secondary/40",
                                late && "bg-amber-50/60",
                                highlighted.has(a.id) && "row-new",
                              )}
                            >
                              <td className="px-4 py-3">
                                <span className={cn("font-medium whitespace-nowrap tabular-nums", dim && "text-muted-foreground line-through decoration-muted-foreground/40")}>
                                  {a.time_label}
                                </span>
                                {late && now !== null ? (
                                  <span className="mt-0.5 flex items-center gap-1 text-xs font-medium text-amber-700">
                                    <Clock3 className="size-3" /> {now - minutesOf(a.start_time)} min late
                                  </span>
                                ) : null}
                              </td>
                              <td className={cn("px-3 py-3", dim && "opacity-60")}>
                                <Link href={`/appointments/${a.id}`} className="font-medium hover:text-primary hover:underline">
                                  {a.patient_name}
                                </Link>
                                {a.source === "voice_agent" ? <SourceBadge source={a.source} className="ml-2 h-5 align-middle xl:hidden" /> : null}
                                <span className="block text-xs text-muted-foreground">
                                  {patientLine(a)} · {a.visit_type === "new" ? "New" : "Follow-up"}
                                </span>
                                <span className="mt-0.5 block text-xs xl:hidden"><PhoneReveal phone={a.phone} /></span>
                              </td>
                              <td data-label="Booking code" className="rt-show hidden px-3 py-3 font-mono text-[13px] font-semibold tabular-nums md:table-cell">{a.booking_code}</td>
                              <td className="hidden px-3 py-3 xl:table-cell"><PhoneReveal phone={a.phone} /></td>
                              <td className="hidden px-3 py-3 xl:table-cell"><SourceBadge source={a.source} /></td>
                              <td className="rt-end px-3 py-3">
                                <StatusBadge status={a.status} />
                                {a.status === "booked" || a.status === "confirmed" ? (
                                  <ReminderBadge status={a.reminder_status} className="mt-1 flex" />
                                ) : null}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <AppointmentActions appt={a} bookingWindowDays={bookingWindowDays} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FilterSelect({
  label, value, onChange, options,
}: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={cn("h-10 min-w-40 bg-card", value !== "all" && "border-primary/50 bg-accent text-accent-foreground")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function EmptyState({ title, body }: { title: string; body: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[20px] bg-card px-6 py-16 text-center">
      <CalendarCheck2 className="size-8 text-muted-foreground/60" aria-hidden />
      <p className="font-medium">{title}</p>
      <div className="text-sm text-muted-foreground">{body}</div>
    </div>
  );
}

function LiveIndicator({ status }: { status: LiveStatus }) {
  const label = status === "live" ? "Live" : status === "connecting" ? "Connecting…" : "Auto-refresh every minute";
  const title =
    status === "live"
      ? "New bookings appear here instantly"
      : status === "offline"
        ? "Live updates are off, so the board refreshes every minute"
        : "Connecting to live updates";
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-xs font-medium" title={title} role="status">
      <span className="relative flex size-2" aria-hidden>
        {status === "live" ? <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-500 opacity-60 motion-reduce:hidden" /> : null}
        <span className={cn("relative inline-flex size-2 rounded-full", status === "live" ? "bg-green-500" : status === "connecting" ? "bg-amber-400" : "bg-slate-400")} />
      </span>
      {label}
    </span>
  );
}
