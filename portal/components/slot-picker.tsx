"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { formatInTimeZone } from "date-fns-tz";
import { Loader2 } from "lucide-react";
import { getOpenSlots, type OpenSlot } from "@/app/actions/appointments";
import { minutesOf } from "@/lib/appointments";
import { TZ, addDays, dateAtNoonIST, formatClock, todayIST } from "@/lib/time";
import { cn } from "@/lib/utils";

export type PartOfDay = "any" | "morning" | "afternoon" | "evening";
const PARTS: { value: PartOfDay; label: string }[] = [
  { value: "any", label: "Any time" },
  { value: "morning", label: "Morning" },
  { value: "afternoon", label: "Afternoon" },
  { value: "evening", label: "Evening" },
];

function inPart(time: string, part: PartOfDay) {
  const m = minutesOf(time);
  if (part === "morning") return m < 12 * 60;
  if (part === "afternoon") return m >= 12 * 60 && m < 17 * 60;
  if (part === "evening") return m >= 17 * 60;
  return true;
}

export function dayLabel(d: string, today = todayIST()) {
  if (d === today) return "Today";
  if (d === addDays(today, 1)) return "Tomorrow";
  return formatInTimeZone(dateAtNoonIST(d), TZ, "EEE d MMM");
}

/** Date strip + part-of-day chips + open slots grouped by doctor. */
export function SlotPicker({
  departmentCode, doctorId, gender, bookingWindowDays, date, onDateChange, selectedId, onSelect, reloadKey,
}: {
  departmentCode: string | null;
  doctorId: string | null;
  gender: "M" | "F" | null;
  bookingWindowDays: number;
  date: string;
  onDateChange: (d: string) => void;
  selectedId: string | null;
  onSelect: (slot: OpenSlot | null) => void;
  reloadKey: number;
}) {
  const today = todayIST();
  const days = useMemo(() => Array.from({ length: bookingWindowDays + 1 }, (_, i) => addDays(today, i)), [today, bookingWindowDays]);
  const [part, setPart] = useState<PartOfDay>("any");
  const [slots, setSlots] = useState<OpenSlot[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, startLoading] = useTransition();

  useEffect(() => {
    if (!departmentCode) {
      setSlots(null);
      return;
    }
    startLoading(async () => {
      const res = await getOpenSlots(departmentCode, date);
      setSlots(res.ok ? res.slots : []);
      setError(res.ok ? null : res.message);
    });
  }, [departmentCode, date, reloadKey]);

  const visible = (slots ?? []).filter(
    (s) => (!doctorId || s.doctor_id === doctorId) && (!gender || s.gender === gender) && inPart(s.start_time, part),
  );

  // Keep the parent's selection in sync: fill in the slot details (e.g. preselected from Doctor schedule)
  // or drop a selection the filters now hide.
  useEffect(() => {
    if (selectedId && slots) onSelect(visible.find((s) => s.id === selectedId) ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slots, doctorId, gender, part]);

  const groups = useMemo(() => {
    const map = new Map<string, { name: string; room: string | null; slots: OpenSlot[] }>();
    for (const s of visible) {
      if (!map.has(s.doctor_id)) map.set(s.doctor_id, { name: s.doctor_name, room: s.room, slots: [] });
      map.get(s.doctor_id)!.slots.push(s);
    }
    return [...map.entries()];
  }, [visible]);

  if (!departmentCode) {
    return <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Choose a department first.</p>;
  }

  return (
    <div className="grid gap-4">
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Date">
        {days.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={d === date}
            onClick={() => onDateChange(d)}
            className={cn(
              "h-10 shrink-0 rounded-lg border px-3 text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
              d === date ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary",
            )}
          >
            {dayLabel(d, today)}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Part of day">
        {PARTS.map((p) => (
          <button
            key={p.value}
            type="button"
            aria-pressed={part === p.value}
            onClick={() => setPart(p.value)}
            className={cn(
              "h-9 rounded-full border px-3.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
              part === p.value ? "border-[var(--forest)] bg-[var(--forest)] font-medium text-white" : "bg-white hover:bg-[var(--tile)]",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="min-h-32 rounded-lg border bg-background p-4" aria-live="polite" aria-busy={loading}>
        {loading && slots === null ? (
          <p className="flex h-24 items-center justify-center text-sm text-muted-foreground">
            <Loader2 className="mr-2 size-4 animate-spin" /> Loading free times…
          </p>
        ) : error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : groups.length === 0 ? (
          <p className="flex h-24 items-center justify-center text-center text-sm text-muted-foreground">
            No free times {doctorId || gender || part !== "any" ? "match these choices" : "on this day"}. Try another day.
          </p>
        ) : (
          <div className={cn("grid gap-5", loading && "opacity-50")}>
            {groups.map(([id, g]) => (
              <div key={id}>
                <p className="mb-2 text-sm font-medium">
                  {g.name}
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    {g.slots.length} free{g.room ? ` · Room ${g.room}` : ""}
                  </span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {g.slots.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={selectedId === s.id}
                      onClick={() => onSelect(selectedId === s.id ? null : s)}
                      className={cn(
                        "h-9 min-w-20 rounded-md border px-2.5 text-sm tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                        selectedId === s.id
                          ? "border-primary bg-primary font-semibold text-primary-foreground"
                          : "bg-card hover:border-primary/50 hover:bg-accent",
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
    </div>
  );
}
