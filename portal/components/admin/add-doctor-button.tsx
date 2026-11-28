"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { DoctorForm } from "@/components/admin/doctor-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function AddDoctorButton({ departments }: { departments: { code: string; name: string; slot_minutes: number }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus /> Add doctor</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add a doctor</DialogTitle>
            <DialogDescription>Next you&apos;ll set their weekly OPD schedule, which creates their bookable slots.</DialogDescription>
          </DialogHeader>
          <DoctorForm departments={departments} onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
