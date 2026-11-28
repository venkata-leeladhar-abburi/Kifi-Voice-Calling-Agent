"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CalendarPlus, Loader2, Lock, LockOpen } from "lucide-react";
import { toast } from "sonner";
import { setSlotBlocked } from "@/app/actions/booking";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { STATUS_LABEL, minutesOf, type Status } from "@/lib/appointments";
import { formatClock, nowMinutesIST } from "@/lib/time";
import { cn } from "@/lib/utils";

export type DayCell = {
  slotId: string;
  status: "open" | "booked" | "blocked";
  blockedReason: string | null;
  appt: { id: string; patientName: string; status: Status } | null;
};
export type DayDoctor = { id: string; name: string; room: string | null; booked: number; total: number };

const BOOKED_STYLE: Partial<Record<Status, string>> = {
  booked: "border-blue-200 bg-blue-50 text-blue-900",
  confirmed: "border-teal-200 bg-teal-50 text-teal-900",
  arrived: "border-amber-200 bg-amber-50 text-amber-900",
  in_consultation: "border-violet-200 bg-violet-50 text-violet-900",
  completed: "border-green-200 bg-green-50 text-green-900",
  no_show: "border-red-200 bg-red-50 text-red-900",
};
const BLOCK_LABEL: Record<string, string> = { leave: "Leave", holiday: "Holiday", inactive: "Inactive", manual: "Blocked" };

export function ScheduleDay({
  date, today, times, doctors, cells, notWorking,
}: { date: string; today: string; times: string[]; doctors: DayDoctor[]; cells: Record<string, Record<string, DayCell>>; notWorking: string[] }) {
  const nowMin = date === today ? nowMinutesIST() : date < today ? Infinity : -1;

  if (doctors.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-card px-6 py-16 text-center text-sm text-muted-foreground">
        No OPD slots in this department on this day.
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      <Legend />
      <div className="overflow-auto rounded-xl border bg-card" style={{ maxHeight: "calc(100dvh - 260px)" }}>
        <table className="w-full border-separate border-spacing-0 text-sm">
          <caption className="sr-only">Slots per doctor</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky top-0 left-0 z-20 w-24 border-b bg-card px-3 py-3 text-left text-xs font-medium text-muted-foreground">Time</th>
              {doctors.map((d) => (
                <th key={d.id} scope="col" className="sticky top-0 z-10 min-w-44 border-b border-l bg-card px-3 py-3 text-left">
                  <span className="block font-semibold">{d.name}</span>
                  <span className="block text-xs font-normal text-muted-foreground tabular-nums">
                    {d.booked}/{d.total} booked{d.room ? ` · Room ${d.room}` : ""}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {times.map((t) => {
              const past = minutesOf(t) < nowMin;
              return (
                <tr key={t}>
                  <th scope="row" className={cn("sticky left-0 z-10 border-b bg-card px-3 py-1.5 text-left text-xs font-medium tabular-nums", past ? "text-muted-foreground/60" : "text-muted-foreground")}>
                    {formatClock(t)}
                  </th>
                  {doctors.map((d) => (
                    <td key={d.id} className="border-b border-l p-1">
                      <Cell cell={cells[d.id]?.[t]} past={past} time={t} doctor={d.name} />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {notWorking.length ? <p className="text-sm text-muted-foreground">Not in OPD this day: {notWorking.join(", ")}.</p> : null}
    </div>
  );
}

function Cell({ cell, past, time, doctor }: { cell: DayCell | undefined; past: boolean; time: string; doctor: string }) {
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  if (!cell) return <div className="h-9" aria-hidden />;

  const base = "flex h-9 w-full items-center gap-1.5 rounded-md border px-2 text-left text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/40";

  if (cell.status === "booked" && cell.appt) {
    return (
      <Link href={`/appointments/${cell.appt.id}`} className={cn(base, "font-medium hover:brightness-95", BOOKED_STYLE[cell.appt.status] ?? "bg-secondary")}>
        <span className="truncate">{cell.appt.patientName}</span>
        <span className="ml-auto shrink-0 text-[10px] opacity-75">{STATUS_LABEL[cell.appt.status]}</span>
      </Link>
    );
  }

  const toggle = (blocked: boolean) =>
    startTransition(async () => {
      const res = await setSlotBlocked(cell.slotId, blocked);
      if (res.ok) {
        toast.success(`${doctor}, ${formatClock(time)}: ${res.message.toLowerCase()}`);
        setOpen(false);
      } else toast.error(res.message);
    });

  if (cell.status === "blocked") {
    const manual = cell.blockedReason === "manual";
    const label = BLOCK_LABEL[cell.blockedReason ?? ""] ?? "Blocked";
    const box = (
      <span className={cn(base, "slot-striped border-slate-200 text-slate-600", manual && "cursor-pointer hover:border-slate-400")}>
        <Lock className="size-3 shrink-0" /> {label}
      </span>
    );
    if (!manual) return <div title={`${label}: managed from the admin pages`}>{box}</div>;
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" className="w-full" aria-label={`${formatClock(time)} blocked. Options`}>{box}</button>
        </PopoverTrigger>
        <PopoverContent className="w-56 p-2" align="start">
          <Button variant="ghost" className="w-full justify-start" disabled={pending} onClick={() => toggle(false)}>
            {pending ? <Loader2 className="animate-spin" /> : <LockOpen />} Unblock this slot
          </Button>
        </PopoverContent>
      </Popover>
    );
  }

  // Open slot
  if (past) {
    return <span className={cn(base, "border-dashed text-muted-foreground/50")}>Past</span>;
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className={cn(base, "border-dashed border-primary/30 text-primary/80 hover:border-primary hover:bg-accent")} aria-label={`${formatClock(time)} free. Options`}>
          Free
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-2" align="start">
        <p className="px-2 pt-1 pb-2 text-xs text-muted-foreground">{doctor} · {formatClock(time)}</p>
        <Button variant="ghost" className="w-full justify-start" asChild>
          <Link href={`/book?slot=${cell.slotId}`}><CalendarPlus /> Book this slot</Link>
        </Button>
        <Button variant="ghost" className="w-full justify-start" disabled={pending} onClick={() => toggle(true)}>
          {pending ? <Loader2 className="animate-spin" /> : <Lock />} Block this slot
        </Button>
      </PopoverContent>
    </Popover>
  );
}

function Legend() {
  const item = (cls: string, label: string) => (
    <span className="inline-flex items-center gap-1.5"><span className={cn("size-3 rounded-sm border", cls)} aria-hidden />{label}</span>
  );
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {item("border-dashed border-primary/50 bg-card", "Free")}
      {item("border-blue-200 bg-blue-50", "Booked")}
      {item("border-amber-200 bg-amber-50", "Arrived")}
      {item("border-green-200 bg-green-50", "Completed")}
      {item("border-red-200 bg-red-50", "No-show")}
      {item("slot-striped border-slate-200", "Blocked / leave / holiday")}
    </div>
  );
}
