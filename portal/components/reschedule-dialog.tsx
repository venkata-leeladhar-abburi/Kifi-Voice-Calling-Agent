"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { formatInTimeZone } from "date-fns-tz";
import { CalendarClock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getOpenSlots, rescheduleAppointment, type OpenSlot } from "@/app/actions/appointments";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Appointment } from "@/lib/appointments";
import { TZ, addDays, dateAtNoonIST, formatClock, todayIST } from "@/lib/time";
import { cn } from "@/lib/utils";

type Props = {
  appt: Pick<Appointment, "id" | "patient_name" | "department_code" | "department_name" | "doctor_id" | "appt_date">;
  bookingWindowDays: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function RescheduleDialog({ appt, bookingWindowDays, open, onOpenChange }: Props) {
  const today = todayIST();
  const days = useMemo(() => Array.from({ length: bookingWindowDays + 1 }, (_, i) => addDays(today, i)), [today, bookingWindowDays]);
  const [date, setDate] = useState(appt.appt_date >= today ? appt.appt_date : today);
  const [slots, setSlots] = useState<OpenSlot[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<OpenSlot | null>(null);
  const [loading, startLoading] = useTransition();
  const [saving, startSaving] = useTransition();
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!open) return;
    setSelected(null);
    startLoading(async () => {
      const res = await getOpenSlots(appt.department_code, date);
      if (res.ok) {
        setSlots(res.slots);
        setLoadError(null);
      } else {
        setSlots([]);
        setLoadError(res.message);
      }
    });
  }, [open, date, appt.department_code, reloadKey]);

  // Group by doctor, the patient's current doctor first.
  const groups = useMemo(() => {
    const map = new Map<string, { name: string; room: string | null; slots: OpenSlot[] }>();
    for (const s of slots ?? []) {
      if (!map.has(s.doctor_id)) map.set(s.doctor_id, { name: s.doctor_name, room: s.room, slots: [] });
      map.get(s.doctor_id)!.slots.push(s);
    }
    return [...map.entries()].sort(([a], [b]) => (a === appt.doctor_id ? -1 : b === appt.doctor_id ? 1 : 0));
  }, [slots, appt.doctor_id]);

  function confirm() {
    if (!selected) return;
    startSaving(async () => {
      const res = await rescheduleAppointment(appt.id, selected.id);
      if (res.ok) {
        toast.success(res.message);
        onOpenChange(false);
      } else {
        toast.error(res.message);
        setReloadKey((k) => k + 1); // the slot may have just gone; reload the grid
      }
    });
  }

  const dayLabel = (d: string) =>
    d === today ? "Today" : d === addDays(today, 1) ? "Tomorrow" : formatInTimeZone(dateAtNoonIST(d), TZ, "EEE d");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Reschedule {appt.patient_name}</DialogTitle>
          <DialogDescription>
            Pick a new time in {appt.department_name}. The old slot is freed and the patient gets a new booking code.
          </DialogDescription>
        </DialogHeader>

        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="listbox" aria-label="Date">
          {days.map((d) => (
            <button
              key={d}
              type="button"
              role="option"
              aria-selected={d === date}
              onClick={() => setDate(d)}
              className={cn(
                "h-10 shrink-0 rounded-lg border px-3 text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                d === date ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary",
              )}
            >
              {dayLabel(d)}
            </button>
          ))}
        </div>

        <div className="max-h-[45vh] min-h-40 overflow-y-auto rounded-lg border bg-background p-3">
          {loading && slots === null ? (
            <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
              <Loader2 className="mr-2 size-4 animate-spin" /> Loading free times…
            </div>
          ) : loadError ? (
            <p className="p-4 text-sm text-destructive">{loadError}</p>
          ) : groups.length === 0 ? (
            <p className="flex h-32 items-center justify-center text-center text-sm text-muted-foreground">
              No free times on this day. Try another date.
            </p>
          ) : (
            <div className={cn("grid gap-4", loading && "opacity-50")}>
              {groups.map(([doctorId, g]) => (
                <div key={doctorId}>
                  <p className="mb-2 text-sm font-medium">
                    {g.name}
                    {doctorId === appt.doctor_id ? <span className="ml-2 text-xs font-normal text-primary">Current doctor</span> : null}
                    {g.room ? <span className="ml-2 text-xs font-normal text-muted-foreground">Room {g.room}</span> : null}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {g.slots.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelected(s)}
                        aria-pressed={selected?.id === s.id}
                        className={cn(
                          "h-9 min-w-20 rounded-md border px-2.5 text-sm tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                          selected?.id === s.id ? "border-[var(--forest)] bg-[var(--forest)] font-semibold text-white" : "bg-white hover:border-primary/50",
                        )}
                      >
                        {formatClock(s.start_time)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Keep current time
          </Button>
          <Button onClick={confirm} disabled={!selected || saving}>
            {saving ? <Loader2 className="animate-spin" /> : <CalendarClock />}
            {selected ? `Move to ${dayLabel(date)}, ${formatClock(selected.start_time)}` : "Pick a time"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
