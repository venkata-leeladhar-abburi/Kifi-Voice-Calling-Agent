"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { CheckCircle2, Printer } from "lucide-react";
import type { BookingSlip } from "@/app/actions/booking";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { HOSPITAL_NAME } from "@/lib/brand";

function SlipBody({ slip }: { slip: BookingSlip }) {
  const where = [slip.location, slip.room ? `Room ${slip.room}` : null].filter(Boolean).join(", ");
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
      <dt className="text-muted-foreground">Patient</dt><dd className="font-medium">{slip.patient_name}</dd>
      <dt className="text-muted-foreground">Doctor</dt><dd>{slip.doctor_name} · {slip.department}</dd>
      <dt className="text-muted-foreground">When</dt><dd className="font-medium">{slip.date_spoken}, {slip.time}</dd>
      <dt className="text-muted-foreground">Arrive by</dt><dd>{slip.arrive_by}</dd>
      {where ? (<><dt className="text-muted-foreground">Where</dt><dd>{where}</dd></>) : null}
      <dt className="text-muted-foreground">Pay at counter</dt>
      <dd>
        <span className="font-medium">Rs {slip.total_payable_at_counter}</span>
        {slip.registration_fee > 0 ? (
          <span className="text-muted-foreground"> ({slip.consultation_fee} consultation + {slip.registration_fee} registration)</span>
        ) : null}
      </dd>
    </dl>
  );
}

/** Success dialog after booking, with a printable slip. */
export function BookingSlipDialog({ slip, onClose }: { slip: BookingSlip | null; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <>
      <Dialog open={!!slip} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-md">
          {slip ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <CheckCircle2 className="size-5 text-green-600" /> Appointment booked
                </DialogTitle>
                <DialogDescription>Give the patient this booking code.</DialogDescription>
              </DialogHeader>
              <div className="flex items-center justify-center gap-2 rounded-xl bg-accent py-5">
                <span className="font-mono text-4xl font-bold tracking-wider text-accent-foreground tabular-nums">{slip.booking_code}</span>
                <CopyButton value={slip.booking_code} label="Copy booking code" />
              </div>
              <SlipBody slip={slip} />
              <DialogFooter className="gap-2 sm:justify-between">
                <Button variant="outline" asChild>
                  <Link href={`/appointments/${slip.appointment_id}`}>View appointment</Link>
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => window.print()}>
                    <Printer /> Print slip
                  </Button>
                  <Button onClick={onClose}>Book another</Button>
                </div>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Print-only copy (see .print-root in globals.css) */}
      {mounted && slip
        ? createPortal(
            <div className="print-root">
              <div className="print-slip">
                <p className="text-base font-semibold">{HOSPITAL_NAME}</p>
                <p className="mb-4 text-xs">Appointment slip</p>
                <p className="mb-1 text-xs">Booking code</p>
                <p className="mb-4 font-mono text-3xl font-bold tracking-wider">{slip.booking_code}</p>
                <SlipBody slip={slip} />
                <p className="mt-5 text-xs">
                  Please arrive by {slip.arrive_by}. The slot is held for 15 minutes after the appointment time. To cancel or change,
                  call the hospital with your booking code.
                </p>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
