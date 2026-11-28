"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { AlertTriangle, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { addLeave, deleteLeave, upcomingForDoctor } from "@/app/actions/admin";
import { Field, FormMessage } from "@/components/admin/field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export type Leave = { id: number; start_date: string; end_date: string; reason: string | null; affected: { id: string; patient_name: string; date_label: string; time_label: string }[] };
type Upcoming = Awaited<ReturnType<typeof upcomingForDoctor>>;

export function LeavesEditor({ doctorId, leaves, today }: { doctorId: string; leaves: Leave[]; today: string }) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reason, setReason] = useState("");
  const [impact, setImpact] = useState<Upcoming | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startT] = useTransition();
  const [deleting, setDeleting] = useState<number | null>(null);

  useEffect(() => {
    if (!start || !end || end < start) return setImpact(null);
    let stale = false;
    upcomingForDoctor(doctorId, start, end).then((r) => !stale && setImpact(r));
    return () => { stale = true; };
  }, [doctorId, start, end]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startT(async () => {
      const res = await addLeave(doctorId, start, end, reason);
      if (!res.ok) return setError(res.message);
      toast.success(res.message);
      setStart(""); setEnd(""); setReason(""); setImpact(null);
    });
  }

  const upcoming = leaves.filter((l) => l.end_date >= today);
  const past = leaves.filter((l) => l.end_date < today);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
      <Card>
        <CardHeader><CardTitle>Add leave</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Field id="lstart" label="First day"><Input id="lstart" type="date" min={today} value={start} onChange={(e) => { setStart(e.target.value); if (!end || end < e.target.value) setEnd(e.target.value); }} required /></Field>
              <Field id="lend" label="Last day"><Input id="lend" type="date" min={start || today} value={end} onChange={(e) => setEnd(e.target.value)} required /></Field>
            </div>
            <Field id="lreason" label="Reason (optional)"><Input id="lreason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Conference, personal…" /></Field>
            {impact && impact.length > 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <p className="flex items-center gap-1.5 font-medium"><AlertTriangle className="size-4" /> {impact.length} patient{impact.length === 1 ? " is" : "s are"} already booked then</p>
                <p className="mt-0.5 text-xs">Their bookings stay. Reschedule each one after adding the leave:</p>
                <ul className="mt-2 grid max-h-40 gap-1 overflow-y-auto text-xs">
                  {impact.map((a) => (
                    <li key={a.id}><Link href={`/appointments/${a.id}`} className="font-medium underline">{a.patient_name}</Link> · {a.date_label}, {a.time_label}</li>
                  ))}
                </ul>
              </div>
            ) : impact ? <p className="text-xs text-muted-foreground">No patients are booked in these days.</p> : null}
            <FormMessage error={error} />
            <Button type="submit" disabled={pending || !start || !end}>{pending ? <Loader2 className="animate-spin" /> : <Plus />} Add leave</Button>
          </form>
        </CardContent>
      </Card>

      <Card className="gap-0 overflow-hidden pb-0">
        <CardHeader className="border-b pb-4"><CardTitle>Leaves</CardTitle></CardHeader>
        <CardContent className="px-0">
          {leaves.length === 0 ? <p className="px-6 py-10 text-center text-sm text-muted-foreground">No leaves recorded.</p> : (
            <ul className="divide-y">
              {[...upcoming, ...past].map((l) => (
                <li key={l.id} className="flex flex-wrap items-start gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium tabular-nums">
                      {l.start_date === l.end_date ? l.start_date : `${l.start_date} → ${l.end_date}`}
                      {l.end_date < today ? <span className="ml-2 text-xs font-normal text-muted-foreground">Past</span> : null}
                    </p>
                    {l.reason ? <p className="text-sm text-muted-foreground">{l.reason}</p> : null}
                    {l.affected.length ? (
                      <p className="mt-1 text-xs text-amber-800">
                        Still booked: {l.affected.map((a, i) => (
                          <span key={a.id}>{i ? ", " : ""}<Link href={`/appointments/${a.id}`} className="underline">{a.patient_name}</Link> ({a.date_label.split(",")[0]} {a.time_label})</span>
                        ))}
                      </p>
                    ) : null}
                  </div>
                  {l.end_date >= today ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/5 hover:text-destructive"
                      disabled={deleting === l.id}
                      onClick={() => {
                        setDeleting(l.id);
                        deleteLeave(doctorId, l.id).then((res) => {
                          setDeleting(null);
                          if (res.ok) toast.success(res.message);
                          else toast.error(res.message);
                        });
                      }}
                    >
                      {deleting === l.id ? <Loader2 className="animate-spin" /> : <Trash2 />} Remove
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
