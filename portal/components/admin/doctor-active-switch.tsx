"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { setDoctorActive, upcomingForDoctor } from "@/app/actions/admin";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";

type Upcoming = Awaited<ReturnType<typeof upcomingForDoctor>>;

/** Active toggle. Turning a doctor off first shows any patients still booked with them. */
export function DoctorActiveSwitch({ id, name, active }: { id: string; name: string; active: boolean }) {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState<Upcoming | null>(null);

  const apply = (on: boolean) =>
    start(async () => {
      const res = await setDoctorActive(id, on);
      if (res.ok) toast.success(`${name}: ${res.message}`);
      else toast.error(res.message);
      setConfirm(null);
    });

  return (
    <>
      <Switch
        checked={active}
        disabled={pending}
        aria-label={`${name} active`}
        onCheckedChange={(on) => {
          if (on) return apply(true);
          start(async () => setConfirm(await upcomingForDoctor(id)));
        }}
      />
      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Make {name} inactive?</AlertDialogTitle>
            <AlertDialogDescription>
              Asha and reception stop offering them. Their open future slots are blocked.
              {confirm?.length ? ` ${confirm.length} patient${confirm.length === 1 ? " is" : "s are"} still booked with them. Reschedule or cancel these:` : " No patients are booked with them."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {confirm?.length ? (
            <ul className="max-h-48 overflow-y-auto rounded-lg border text-sm">
              {confirm.map((a) => (
                <li key={a.id} className="flex justify-between gap-3 border-b px-3 py-2 last:border-0">
                  <Link href={`/appointments/${a.id}`} className="font-medium hover:text-primary hover:underline">{a.patient_name}</Link>
                  <span className="text-muted-foreground tabular-nums">{a.date_label}, {a.time_label}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel>Keep active</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={() => apply(false)}>Make inactive</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
