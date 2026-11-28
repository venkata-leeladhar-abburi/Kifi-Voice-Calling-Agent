"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { formatInTimeZone } from "date-fns-tz";
import { AlertTriangle, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { addHoliday, bookingsOnDate, deleteHoliday } from "@/app/actions/admin";
import { Field, FormMessage } from "@/components/admin/field";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TZ, dateAtNoonIST } from "@/lib/time";

type Booked = Awaited<ReturnType<typeof bookingsOnDate>>;
const fmt = (d: string) => formatInTimeZone(dateAtNoonIST(d), TZ, "EEE, d MMM yyyy");

export function HolidaysEditor({ holidays, today, bookedCounts }: { holidays: { holiday_date: string; name: string }[]; today: string; bookedCounts: Record<string, number> }) {
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [impact, setImpact] = useState<Booked | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [toDelete, setToDelete] = useState<{ holiday_date: string; name: string } | null>(null);

  useEffect(() => {
    if (!date) return setImpact(null);
    let stale = false;
    bookingsOnDate(date).then((r) => !stale && setImpact(r));
    return () => { stale = true; };
  }, [date]);

  const upcoming = holidays.filter((h) => h.holiday_date >= today);
  const past = holidays.filter((h) => h.holiday_date < today).reverse();

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
      <Card>
        <CardHeader><CardTitle>Add holiday</CardTitle></CardHeader>
        <CardContent>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              start(async () => {
                const res = await addHoliday(date, name);
                if (!res.ok) return setError(res.message);
                toast.success(res.message);
                setDate(""); setName("");
              });
            }}
          >
            <Field id="hdate" label="Date"><Input id="hdate" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} required /></Field>
            <Field id="hname" label="Name"><Input id="hname" value={name} onChange={(e) => setName(e.target.value)} placeholder="Diwali" required /></Field>
            {impact && impact.length ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <p className="flex items-center gap-1.5 font-medium"><AlertTriangle className="size-4" /> {impact.length} patient{impact.length === 1 ? " is" : "s are"} booked that day</p>
                <p className="mt-0.5 text-xs">Their bookings stay. Reschedule or cancel them after adding the holiday:</p>
                <ul className="mt-2 grid max-h-40 gap-1 overflow-y-auto text-xs">
                  {impact.map((a) => <li key={a.id}><Link href={`/appointments/${a.id}`} className="font-medium underline">{a.patient_name}</Link> · {a.doctor_name} · {a.time_label}</li>)}
                </ul>
              </div>
            ) : impact ? <p className="text-xs text-muted-foreground">Nobody is booked that day.</p> : null}
            <FormMessage error={error} />
            <Button type="submit" disabled={pending || !date || !name.trim()}>{pending ? <Loader2 className="animate-spin" /> : <Plus />} Add holiday</Button>
          </form>
        </CardContent>
      </Card>

      <Card className="gap-0 overflow-hidden pb-0">
        <CardHeader className="border-b pb-4"><CardTitle>Upcoming holidays</CardTitle></CardHeader>
        <CardContent className="px-0">
          {upcoming.length === 0 ? <p className="px-6 py-10 text-center text-sm text-muted-foreground">No upcoming holidays.</p> : (
            <ul className="divide-y">
              {upcoming.map((h) => (
                <li key={h.holiday_date} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{h.name}</p>
                    <p className="text-sm text-muted-foreground tabular-nums">
                      {fmt(h.holiday_date)}
                      {bookedCounts[h.holiday_date] ? <span className="ml-2 text-amber-700">· {bookedCounts[h.holiday_date]} still booked</span> : null}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/5 hover:text-destructive" onClick={() => setToDelete(h)}>
                    <Trash2 /> Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {past.length ? (
            <details className="border-t">
              <summary className="cursor-pointer px-5 py-3 text-sm text-muted-foreground">Past holidays ({past.length})</summary>
              <ul className="divide-y border-t text-sm text-muted-foreground">
                {past.map((h) => <li key={h.holiday_date} className="flex justify-between px-5 py-2"><span>{h.name}</span><span className="tabular-nums">{fmt(h.holiday_date)}</span></li>)}
              </ul>
            </details>
          ) : null}
        </CardContent>
      </Card>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>The OPD opens on {toDelete ? fmt(toDelete.holiday_date) : ""} and its slots become bookable again.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep holiday</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => toDelete && deleteHoliday(toDelete.holiday_date).then((r) => (r.ok ? toast.success(r.message) : toast.error(r.message)))}
            >
              Remove holiday
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
