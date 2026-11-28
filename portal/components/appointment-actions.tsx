"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  CalendarClock, CheckCircle2, ChevronRight, Loader2, MoreHorizontal, PhoneCall, Stethoscope, Undo2, UserCheck, UserX, XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { setAppointmentStatus } from "@/app/actions/appointments";
import { RescheduleDialog } from "@/components/reschedule-dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { STATUS_LABEL, canMoveTo, canReschedule, type Appointment, type Status } from "@/lib/appointments";
import { cn } from "@/lib/utils";

type Appt = Pick<
  Appointment,
  "id" | "status" | "booking_code" | "patient_name" | "department_code" | "department_name" | "doctor_id" | "appt_date" | "time_label"
>;

const PRIMARY: Partial<Record<Status, { to: Status; label: string; icon: React.ElementType }>> = {
  booked: { to: "arrived", label: "Arrived", icon: UserCheck },
  confirmed: { to: "arrived", label: "Arrived", icon: UserCheck },
  arrived: { to: "in_consultation", label: "Start consult", icon: Stethoscope },
  in_consultation: { to: "completed", label: "Completed", icon: CheckCircle2 },
  no_show: { to: "arrived", label: "Arrived late", icon: UserCheck },
};

const CANCEL_REASONS = ["Patient asked to cancel", "Doctor unavailable", "Booked by mistake", "Other"];

export function AppointmentActions({
  appt, bookingWindowDays, variant = "row",
}: { appt: Appt; bookingWindowDays: number; variant?: "row" | "detail" }) {
  const [pending, startTransition] = useTransition();
  const [busyTo, setBusyTo] = useState<Status | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [noShowOpen, setNoShowOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [reason, setReason] = useState(CANCEL_REASONS[0]);
  const [otherReason, setOtherReason] = useState("");

  function change(to: Status, why?: string, after?: () => void) {
    setBusyTo(to);
    startTransition(async () => {
      const res = await setAppointmentStatus(appt.id, to, why);
      setBusyTo(null);
      if (res.ok) {
        toast.success(`${appt.patient_name} · ${STATUS_LABEL[to]}`);
        after?.();
      } else {
        toast.error(res.message);
      }
    });
  }

  const primary = PRIMARY[appt.status];
  const can = (to: Status) => canMoveTo(appt.status, to);
  const secondary = [
    can("confirmed") && { key: "confirm", label: "Mark confirmed", icon: PhoneCall, onSelect: () => change("confirmed") },
    can("completed") && appt.status === "arrived" && { key: "complete", label: "Completed (skip consult)", icon: CheckCircle2, onSelect: () => change("completed") },
    can("booked") && { key: "undo", label: "Undo arrived", icon: Undo2, onSelect: () => change("booked") },
    canReschedule(appt) && { key: "reschedule", label: "Reschedule", icon: CalendarClock, onSelect: () => setRescheduleOpen(true) },
    can("no_show") && { key: "noshow", label: "No-show", icon: UserX, onSelect: () => setNoShowOpen(true), danger: true },
    can("cancelled") && { key: "cancel", label: "Cancel appointment", icon: XCircle, onSelect: () => setCancelOpen(true), danger: true },
  ].filter(Boolean) as { key: string; label: string; icon: React.ElementType; onSelect: () => void; danger?: boolean }[];

  const finalReason = reason === "Other" ? otherReason.trim() || "Other" : reason;

  const dialogs = (
    <>
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel {appt.patient_name}&apos;s appointment?</DialogTitle>
            <DialogDescription>
              {appt.booking_code} · {appt.time_label}. The slot opens up for others. This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Reason</legend>
            {CANCEL_REASONS.map((r) => (
              <label key={r} className="flex h-10 cursor-pointer items-center gap-3 rounded-lg border px-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-accent">
                <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-[var(--primary)]" />
                {r}
              </label>
            ))}
            {reason === "Other" ? (
              <div className="mt-1 grid gap-1.5">
                <Label htmlFor={`other-${appt.id}`} className="sr-only">Other reason</Label>
                <Textarea id={`other-${appt.id}`} value={otherReason} onChange={(e) => setOtherReason(e.target.value)} placeholder="Short reason" rows={2} />
              </div>
            ) : null}
          </fieldset>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>Keep appointment</Button>
            <Button
              variant="destructive"
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={pending}
              onClick={() => change("cancelled", finalReason, () => setCancelOpen(false))}
            >
              {busyTo === "cancelled" ? <Loader2 className="animate-spin" /> : null}
              Cancel appointment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={noShowOpen} onOpenChange={setNoShowOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark {appt.patient_name} as no-show?</AlertDialogTitle>
            <AlertDialogDescription>
              The system does this by itself 15 minutes after the appointment time. Repeated no-shows pause phone booking for
              this number. If they turn up later, use “Arrived late”.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not now</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={() => change("no_show")}>
              Mark no-show
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {canReschedule(appt) ? (
        <RescheduleDialog appt={appt} bookingWindowDays={bookingWindowDays} open={rescheduleOpen} onOpenChange={setRescheduleOpen} />
      ) : null}
    </>
  );

  const primaryButton = primary ? (
    <Button
      size={variant === "row" ? "sm" : "default"}
      variant={variant === "row" ? "outline" : "default"}
      disabled={pending}
      onClick={() => change(primary.to)}
      className={cn(variant === "row" && "border-primary/40 text-primary hover:bg-accent hover:text-accent-foreground")}
    >
      {busyTo === primary.to ? <Loader2 className="animate-spin" /> : <primary.icon />}
      {primary.label}
    </Button>
  ) : null;

  if (variant === "detail") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        {primaryButton}
        {secondary.map((s) => (
          <Button
            key={s.key}
            variant="outline"
            disabled={pending}
            onClick={s.onSelect}
            className={cn(s.danger && "text-destructive hover:bg-destructive/5 hover:text-destructive")}
          >
            <s.icon /> {s.label}
          </Button>
        ))}
        {dialogs}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-end gap-1">
      {primaryButton}
      {secondary.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${appt.patient_name}`} disabled={pending}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {secondary.map((s, i) => (
              <div key={s.key}>
                {s.danger && !secondary[i - 1]?.danger ? <DropdownMenuSeparator /> : null}
                <DropdownMenuItem onSelect={s.onSelect} variant={s.danger ? "destructive" : "default"} className="h-9 px-2">
                  <s.icon /> {s.label}
                </DropdownMenuItem>
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      <Button variant="ghost" size="icon-sm" asChild aria-label={`Open ${appt.booking_code}`}>
        <Link href={`/appointments/${appt.id}`}>
          <ChevronRight />
        </Link>
      </Button>
      {dialogs}
    </div>
  );
}
