"use client";

import { useState, useTransition } from "react";
import { Copy, Loader2, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { applyScheduleToSlots, saveSchedule, type ScheduleRow } from "@/app/actions/admin";
import { FormMessage } from "@/components/admin/field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const DAYS = [1, 2, 3, 4, 5, 6, 0];
const DAY_NAME = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type Block = { key: number; weekday: number; start: string; end: string };
const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

export function ScheduleEditor({
  doctorId, slotMinutes, initial, canApply,
}: { doctorId: string; slotMinutes: number; initial: ScheduleRow[]; canApply: boolean }) {
  let seq = 0;
  const [blocks, setBlocks] = useState<Block[]>(() =>
    initial.map((r) => ({ key: seq++, weekday: r.weekday, start: r.start_time.slice(0, 5), end: r.end_time.slice(0, 5) })),
  );
  const [nextKey, setNextKey] = useState(initial.length + 1);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(initial.length > 0);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const [applying, startApply] = useTransition();

  const update = (fn: (b: Block[]) => Block[]) => { setBlocks(fn); setDirty(true); };
  const add = (weekday: number) => {
    const day = blocks.filter((b) => b.weekday === weekday);
    const last = day[day.length - 1];
    const start = last ? last.end : "10:00";
    const endMin = Math.min(toMin(start) + 180, 23 * 60);
    update((b) => [...b, { key: nextKey, weekday, start, end: `${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}` }]);
    setNextKey((k) => k + 1);
  };
  const copyMonday = () => {
    const mon = blocks.filter((b) => b.weekday === 1);
    if (!mon.length) return toast.error("Add Monday's hours first.");
    let k = nextKey;
    update((b) => [...b.filter((x) => x.weekday === 1 || x.weekday === 0), ...[2, 3, 4, 5, 6].flatMap((d) => mon.map((m) => ({ ...m, key: k++, weekday: d })))]);
    setNextKey(k);
  };
  const slotsPerWeek = blocks.reduce((n, b) => n + Math.max(0, Math.floor((toMin(b.end) - toMin(b.start)) / slotMinutes)), 0);

  function save() {
    setError(null);
    startSave(async () => {
      const res = await saveSchedule(doctorId, blocks.map((b) => ({ weekday: b.weekday, start_time: b.start, end_time: b.end })));
      if (!res.ok) return setError(res.message);
      toast.success(res.message);
      setDirty(false);
      setSaved(true);
    });
  }
  function apply() {
    startApply(async () => {
      const res = await applyScheduleToSlots(doctorId);
      if (res.ok) toast.success(res.message);
      else setError(res.message);
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Weekly OPD hours</CardTitle>
          <CardDescription className="mt-1">
            {slotMinutes}-minute slots · about {slotsPerWeek} slots a week. A doctor can have more than one block a day (e.g. morning and evening).
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={copyMonday}><Copy /> Copy Monday to Tue–Sat</Button>
      </CardHeader>
      <CardContent className="grid gap-1">
        {DAYS.map((d) => {
          const day = blocks.filter((b) => b.weekday === d);
          return (
            <div key={d} className="grid gap-2 border-b py-3 last:border-0 sm:grid-cols-[120px_1fr]">
              <p className="pt-2 text-sm font-medium">{DAY_NAME[d]}</p>
              <div className="grid gap-2">
                {day.length === 0 ? <p className="pt-2 text-sm text-muted-foreground">No OPD</p> : null}
                {day.map((b) => (
                  <div key={b.key} className="flex flex-wrap items-center gap-2">
                    <label className="sr-only" htmlFor={`s-${b.key}`}>{DAY_NAME[d]} start</label>
                    <Input id={`s-${b.key}`} type="time" step={300} value={b.start} onChange={(e) => update((all) => all.map((x) => (x.key === b.key ? { ...x, start: e.target.value } : x)))} className="w-32 tabular-nums" />
                    <span className="text-sm text-muted-foreground">to</span>
                    <label className="sr-only" htmlFor={`e-${b.key}`}>{DAY_NAME[d]} end</label>
                    <Input id={`e-${b.key}`} type="time" step={300} value={b.end} onChange={(e) => update((all) => all.map((x) => (x.key === b.key ? { ...x, end: e.target.value } : x)))} className="w-32 tabular-nums" />
                    <Button variant="ghost" size="icon-sm" aria-label={`Remove ${DAY_NAME[d]} block`} onClick={() => update((all) => all.filter((x) => x.key !== b.key))}>
                      <Trash2 />
                    </Button>
                  </div>
                ))}
                <Button variant="ghost" size="sm" className="justify-self-start text-primary" onClick={() => add(d)}><Plus /> Add hours</Button>
              </div>
            </div>
          );
        })}
        <div className="mt-3 grid gap-3">
          <FormMessage error={error} />
          <div className="flex flex-wrap items-center justify-end gap-2">
            {dirty ? <span className="mr-auto text-sm text-amber-700">Unsaved changes</span> : null}
            <Button onClick={save} disabled={saving || !dirty}>{saving ? <Loader2 className="animate-spin" /> : <Save />} Save schedule</Button>
            <Button variant="outline" onClick={apply} disabled={applying || dirty || !saved || !canApply} title={!canApply ? "Needs the secret key in .env.local" : undefined}>
              {applying ? <Loader2 className="animate-spin" /> : <RefreshCw />} Apply to future slots
            </Button>
          </div>
          <p className="text-right text-xs text-muted-foreground">
            “Apply” rebuilds this doctor&apos;s free slots for the next 14 days. Booked patients are never moved.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
