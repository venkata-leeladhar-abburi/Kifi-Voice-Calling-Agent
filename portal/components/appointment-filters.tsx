"use client";

import { useState } from "react";
import { Download, FilterX, Search } from "lucide-react";
import { useUrlParams } from "@/components/use-url-params";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SOURCE_LABEL, STATUS_LABEL, type Source, type Status } from "@/lib/appointments";
import { addDays } from "@/lib/time";
import { cn } from "@/lib/utils";

const STATUS_ORDER: Status[] = ["booked", "confirmed", "arrived", "in_consultation", "completed", "no_show", "cancelled", "rescheduled"];

export function AppointmentFilters({
  today, from, to, allDates, departments, doctors, exportHref,
}: {
  today: string;
  from: string;
  to: string;
  allDates: boolean;
  departments: { code: string; name: string }[];
  doctors: { id: string; full_name: string; department_code: string }[];
  exportHref: string;
}) {
  const { params, set, clear } = useUrlParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const dept = params.get("dept") ?? "all";
  const doctor = params.get("doctor") ?? "all";
  const source = params.get("source") ?? "all";
  const statuses = (params.get("status") ?? "").split(",").filter(Boolean);
  const anyFilter = [...params.keys()].some((k) => k !== "page");

  const ranges = [
    { label: "Today", from: today, to: today },
    { label: "Tomorrow", from: addDays(today, 1), to: addDays(today, 1) },
    { label: "Next 7 days", from: today, to: addDays(today, 7) },
    { label: "Last 7 days", from: addDays(today, -7), to: today },
    { label: "Last 30 days", from: addDays(today, -30), to: today },
  ];

  function toggleStatus(s: Status) {
    const next = statuses.includes(s) ? statuses.filter((x) => x !== s) : [...statuses, s];
    set({ status: next.join(",") || null });
  }

  return (
    <div className="mb-5 grid gap-4 rounded-[20px] bg-card p-4">
      <div className="flex flex-wrap items-end gap-3">
        <form
          role="search"
          className="relative min-w-0 basis-full sm:min-w-64 sm:flex-1 sm:basis-0"
          onSubmit={(e) => {
            e.preventDefault();
            set({ q: q.trim() || null });
          }}
        >
          <Label htmlFor="appt-q" className="sr-only">Search</Label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input id="appt-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Booking code, phone or patient name, then Enter" className="pl-9" />
        </form>
        <div className="grid min-w-0 flex-1 gap-1 sm:flex-none">
          <Label htmlFor="from" className="text-xs text-muted-foreground">From</Label>
          <Input id="from" type="date" value={allDates ? "" : from} onChange={(e) => e.target.value && set({ from: e.target.value })} className="w-full tabular-nums sm:w-40" />
        </div>
        <div className="grid min-w-0 flex-1 gap-1 sm:flex-none">
          <Label htmlFor="to" className="text-xs text-muted-foreground">To</Label>
          <Input id="to" type="date" value={allDates ? "" : to} onChange={(e) => e.target.value && set({ to: e.target.value })} className="w-full tabular-nums sm:w-40" />
        </div>
        <Button variant="outline" asChild className="w-full sm:w-auto">
          <a href={exportHref} download><Download /> Excel</a>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {ranges.map((r) => {
          const active = !allDates && from === r.from && to === r.to;
          return (
            <button
              key={r.label}
              type="button"
              aria-pressed={active}
              onClick={() => set({ from: r.from, to: r.to })}
              className={cn(
                "h-8 rounded-full border px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                active ? "border-[var(--forest)] bg-[var(--forest)] font-medium text-white" : "bg-white hover:bg-[var(--tile)]",
              )}
            >
              {r.label}
            </button>
          );
        })}
        <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden />
        <Select value={dept} onValueChange={(v) => set({ dept: v, doctor: null })}>
          <SelectTrigger aria-label="Department" className={cn("h-10 w-full basis-full bg-card sm:w-auto sm:min-w-40 sm:basis-auto", dept !== "all" && "border-primary/50 bg-accent")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All departments</SelectItem>
            {departments.map((d) => <SelectItem key={d.code} value={d.code}>{d.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={doctor} onValueChange={(v) => set({ doctor: v })}>
          <SelectTrigger aria-label="Doctor" className={cn("h-10 w-full basis-full bg-card sm:w-auto sm:min-w-40 sm:basis-auto", doctor !== "all" && "border-primary/50 bg-accent")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All doctors</SelectItem>
            {doctors.filter((d) => dept === "all" || d.department_code === dept).map((d) => <SelectItem key={d.id} value={d.id}>{d.full_name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={source} onValueChange={(v) => set({ source: v })}>
          <SelectTrigger aria-label="Source" className={cn("h-10 w-full basis-full bg-card sm:w-auto sm:min-w-36 sm:basis-auto", source !== "all" && "border-primary/50 bg-accent")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sources</SelectItem>
            {(Object.keys(SOURCE_LABEL) as Source[]).map((s) => <SelectItem key={s} value={s}>{SOURCE_LABEL[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        {anyFilter ? <Button variant="ghost" size="sm" onClick={() => { setQ(""); clear(); }}><FilterX /> Clear all</Button> : null}
      </div>

      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Status (pick any)">
        <span className="mr-1 text-xs text-muted-foreground">Status:</span>
        {STATUS_ORDER.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={statuses.includes(s)}
            onClick={() => toggleStatus(s)}
            className={cn(
              "h-8 rounded-full border px-3 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
              statuses.includes(s) ? "border-primary bg-primary font-medium text-primary-foreground" : "bg-card hover:bg-secondary",
            )}
          >
            {STATUS_LABEL[s]}
          </button>
        ))}
      </div>
    </div>
  );
}
